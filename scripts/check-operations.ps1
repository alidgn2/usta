# Read-only daily check. Do not print raw events, SQL, tokens or identifiers.
param([string]$Cli = 'supabase')
$ErrorActionPreference = 'Stop'
$project = '--remote=vbkvemyylbiauwobewnt'
function Read-PriskociReport {
    param([string[]]$Arguments)
    $raw = & $Cli @Arguments $project --output-format json 2>$null
    if ($LASTEXITCODE -ne 0) { throw "Supabase $($Arguments[0]) failed. Check CLI login and project access." }
    return ($raw -join "`n" | ConvertFrom-Json)
}
$state = Read-PriskociReport @('backups','list')
if ($null -eq $state.backups) { throw 'No backup inventory returned' }
$inventory = @($state.backups)
$complete = @($inventory | Where-Object { $_.status -in 'COMPLETED','SUCCESS','SUCCEEDED' -and $_.inserted_at } |
    Sort-Object { [DateTimeOffset]$_.inserted_at } -Descending)
$latest = if ($complete.Count) { [DateTimeOffset]$complete[0].inserted_at }
$fresh = $null -ne $latest -and $latest -ge [DateTimeOffset]::UtcNow.AddHours(-36)
[pscustomobject]@{ PhysicalBackups = $inventory.Count; PITR = $state.pitr_enabled; LastCompleted = $latest; RecentBackup = $fresh } | Format-List
if (!$fresh) { Write-Warning 'No completed physical backup verified within 36 hours. Check database and Storage recovery separately.' }
$logs = @(Read-PriskociReport @('logs','--service','postgres','--service','auth','--service','edge','--service','functions','--service','function-edge','--level','error','--since','24h','--limit','1000'))
Write-Output "Supabase errors in the last 24 hours (up to 1000): $($logs.Count)"
$logs | Group-Object service | Select-Object Name,Count | Format-Table
if ($logs.Count -ge 1000) { Write-Warning 'Record limit reached.' }
if (!$fresh -or $logs.Count) { exit 2 }
