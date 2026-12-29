import { useEffect, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { local as l } from './topics';

export const towns = {
  podgorica: 'Podgorica', niksic: 'Nikšić', bar: 'Bar', budva: 'Budva',
  kotor: 'Kotor', tivat: 'Tivat', hercegnovi: 'Herceg Novi', cetinje: 'Cetinje',
};
export const services = {
  tow: l('Šlep služba','Çekici','Towing','Эвакуатор'),
  lockout: l('Hitno otvaranje vrata','Çilingir · Kapıda kalma','Emergency door opening','Аварийное открытие дверей'),
  battery: l('Startovanje kablovima','Akü takviyesi','Jump start','Запуск аккумулятора'),
  tire: l('Mobilni vulkanizer','Mobil lastikçi','Mobile tire service','Выездной шиномонтаж'),
  vet: l('Hitna veterinarska pomoć','Acil Veteriner','Emergency vet','Срочная ветеринарная помощь'),
};
export const urgent = {
  noCapital:l('Još nema objavljenih kontakata za Podgoricu.','Podgorica için henüz yayınlanmış işletme yok.','No listings in Podgorica yet.','В Подгорице пока нет опубликованных контактов.'),
  more:l('Prikaži još','Daha fazla göster','Show more','Показать ещё'),
  title:l('Hitne usluge','Acil hizmetler','Urgent services','Срочные услуги'),
  short:l('Hitno','Acil','Urgent','Срочно'),
  intro:l('Pozovite direktno, bez prijave. Provjerite cijenu i dostupnost prije dolaska.','Üye olmadan doğrudan arayın. Hizmet almadan önce müsaitliği ve ücreti teyit edin.','Call directly without signing in. Confirm availability and price before booking.','Звоните без регистрации. Заранее уточните доступность и цену услуги.'),
  city:l('Grad','Şehir','City','Город'), service:l('Usluga','Hizmet','Service','Услуга'),
  all:l('Svi gradovi','Tüm şehirler','All cities','Все города'),
  any:l('Sve usluge','Tüm hizmetler','All services','Все услуги'),
  empty:l('Još nema objavljenih kontakata.','Henüz yayınlanmış işletme yok.','No businesses listed yet.','Пока нет опубликованных контактов.'),
  none:l('Nema rezultata za ovaj izbor.','Bu seçim için işletme bulunamadı.','No matches for these filters.','Нет результатов по этим фильтрам.'),
  reset:l('Ukloni filtere','Filtreleri temizle','Clear filters','Сбросить фильтры'),
  call:l('Pozovi','Hemen ara','Call now','Позвонить'),
  retry:l('Pokušaj ponovo','Tekrar dene','Retry','Повторить'),
  failed:l('Lista nije učitana.','Liste yüklenemedi.','Could not load listings.','Ошибка загрузки списка.'),
  openError:l('Veza nije otvorena','Bağlantı açılamadı','Cannot open link','Не удалось открыть ссылку'),
  close:l('Zatvori','Kapat','Close','Закрыть'),
  add:l('Dodaj firmu','İşletme ekle','Add business','Добавить организацию'),
  name:l('Naziv firme','İşletme adı','Business name','Название организации'),
  phone:l('Telefon','Telefon','Phone','Телефон'),
  hours:l('Radno vrijeme','Çalışma saatleri','Opening hours','Часы работы'),
  nonstop:l('Potvrđeno 24/7','7/24 hizmet teyit edildi','24/7 service confirmed','Работа 24/7 подтверждена'),
  consent:l('Firma je odobrila objavu ovih podataka.','İşletme bu bilgilerin yayınlanmasına izin verdi.','The business approved publishing these details.','Организация разрешила публикацию этих данных.'),
  live:l('Objavljeno','Yayında','Published','Опубликовано'),
  draft:l('Skriveno','Yayında değil','Hidden','Скрыто'),
  hide:l('Sakrij','Yayından kaldır','Unpublish','Снять с публикации'),
  publish:l('Objavi','Yayınla','Publish','Опубликовать'),
  conflict:l('Provjerite podatke i osvježite listu.','Kaydedilemedi. Bilgileri kontrol edip listeyi yenileyin.','Could not save. Check the details and refresh.','Не удалось сохранить. Проверьте данные и обновите список.'),
  duplicate:l('Kontakt već postoji.','Bu numara aynı şehir ve hizmette kayıtlı.','This number is already listed for this service and city.','Номер уже добавлен для этой услуги в этом городе.'),
};
export type Kind = keyof typeof services;
export type Town = keyof typeof towns;
export type Business = {
  id: string; revision: number; name: string; category: Kind; city: Town; phone: string;
  hours: string; whatsapp: boolean; nonstop: boolean; consent: boolean; published: boolean;
};
export const kinds = Object.keys(services) as Kind[];
export const cities = Object.keys(towns) as Town[];
export const whatsappUrl = (phone:string) => 'https://wa.me/' + phone.slice(1);

export function useDirectory(client: SupabaseClient | null, manage = false, updated?: Date) {
  const [rows, setRows] = useState<Business[]>([]);
  const [city, changeCity] = useState(manage ? '' : 'podgorica');
  const [kind, changeKind] = useState('');
  const [cursor, setCursor] = useState({page:0,updated});
  const page = cursor.updated === updated ? cursor.page : 0;
  const setPage = (value:number) => setCursor({page:value,updated});
  const [more, setMore] = useState(false);
  const setCity = (value: string) => { changeCity(value); setPage(0); };
  const setKind = (value: string) => { changeKind(value); setPage(0); };
  const [version, setVersion] = useState(0);
  const [status, setStatus] = useState<'loading'|'ready'|'failed'|'more'>('loading');
  useEffect(() => {
    let active = true;
    async function load() {
      if (!client) throw Error();
      const size = 30;
      let query = client.from('emergency_directory').select('*').order('name').order('id');
      if (!manage) query = query.eq('published',true).eq('consent',true);
      if (city) query = query.eq('city',city);
      if (kind) query = query.eq('category',kind);
      const {data,error} = await query.range(page * size, (page + 1) * size);
      if (!active) return;
      if (error || !data) throw Error();
      setMore(data.length > size);
      setRows(prev => {
        const entries = page ? prev.concat(data.slice(0,size)) : data.slice(0,size);
        return [...new Map(entries.map(row=>[row.id,row])).values()];
      });
      setStatus('ready');
    }
    setStatus(page ? 'more' : 'loading');
    void load().catch(() => { if (active) setStatus('failed'); });
    return () => { active = false; };
  },[client,manage,version,updated,city,kind,page]);
  return { city, kind, setCity, setKind, status, refresh:()=>{setPage(0);setVersion(v=>v+1);},
    more, next:()=>setPage(page+1), defaultView:city==='podgorica'&&!kind,
    clear:()=>{setCity('');setKind('');},
    items:rows };
}
