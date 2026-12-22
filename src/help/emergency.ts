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
  vet: l('Dežurni veterinar','Nöbetçi veteriner','On-call vet','Дежурный ветеринар'),
};
export const urgent = {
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
  const [city, setCity] = useState('');
  const [kind, setKind] = useState('');
  const [version, setVersion] = useState(0);
  const [status, setStatus] = useState<'loading'|'ready'|'failed'>('loading');
  useEffect(() => {
    let active = true;
    async function load() {
      if (!client) throw Error();
      const result: Business[] = [];
      for (let start = 0; ; start += 250) {
        let query = client.from('emergency_directory').select('*').order('name').order('id');
        if (!manage) query = query.eq('published',true).eq('consent',true);
        const {data,error} = await query.range(start,start+249);
        if (!active) return;
        if (error || !data) throw Error();
        result.push(...data);
        if (data.length < 250) break;
      }
      setRows(result);
      setStatus('ready');
    }
    setStatus('loading');
    void load().catch(() => { if (active) setStatus('failed'); });
    return () => { active = false; };
  },[client,manage,version,updated]);
  return { city, kind, setCity, setKind, status, refresh:()=>setVersion(v=>v+1),
    clear:()=>{setCity('');setKind('');}, empty:rows.length===0,
    items:rows.filter(b=>(!city||b.city===city)&&(!kind||b.category===kind)) };
}
