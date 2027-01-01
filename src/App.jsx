import { useEffect, useMemo, useState } from 'react'
import { Home, Search, MapPin, Star, Clock, CalendarDays, ShieldCheck, ChevronDown, ArrowLeft, MessageCircle, Share2, Stethoscope, Pill, FlaskConical, UtensilsCrossed, ShoppingBasket, Wrench, Building2, Bus, BadgeCheck } from 'lucide-react'
import { DOCTORS } from './data/seed.js'
import { fetchLive, submitAppointment, fetchAppointment, clinicSignIn, clinicSignUp, clinicSignOut, onClinicUser, fetchClinicProfile, updateDoctorStatusLive, fetchClinicAppointments, setAppointmentStatus, setAppointmentToken, submitClinicRegistration, clinicResetPassword, fetchRegistrations, approveRegistration, rejectRegistration, deleteDoctor, requestTeamJoin, fetchTeamRequests, approveTeamRequest, rejectTeamRequest, saveTokenSettings, claimClinicToken } from './lib/firebase.js'
import InstallBanner from './components/InstallBanner.jsx'
import { STRINGS } from './lib/i18n.js'

// Sahulat — Marketplace layout (A), doctors first (Sohail, 2026-12-24).
// Structure is City -> Category -> Provider, ready to expand beyond Dir.
// Doctors is the only live category; others show as Coming Soon.

const CITIES = ['Timergara', 'Chakdara', 'Balambat', 'Dir Khas']
const CATEGORIES = [
  { id: 'doctors', icon: Stethoscope, live: true },
  { id: 'pharmacy', icon: Pill },
  { id: 'labs', icon: FlaskConical },
  { id: 'food', icon: UtensilsCrossed },
  { id: 'grocery', icon: ShoppingBasket },
  { id: 'services', icon: Wrench },
  { id: 'offices', icon: Building2 },
  { id: 'transport', icon: Bus },
]
const SPECIALTIES = ['All', 'Medical', 'Surgery', 'Children', 'Gyne', 'Eye', 'Dental']

const L = {
  ps: { tagline: 'هر سهولت، یو ځای', search: 'ډاکټر، کلینیک یا تخصص ولټوئ…', cats: { doctors: 'ډاکټران', pharmacy: 'درملتون', labs: 'لیب', food: 'خوړه', grocery: 'راشن', services: 'خدمتونه', offices: 'دفترونه', transport: 'ټرانسپورټ' }, soon: 'ژر راځي', hero: 'ډاکټر نن شته؟ له کوره له وتلو مخکې وګورئ', heroSub: 'یوازې باوري کلینیک خلک حالت تازه کوي — دروغ نشته.', availableToday: 'نن شته', allDoctors: 'ټول ډاکټران', fee: 'فیس', token: 'ټوکن په WhatsApp', share: 'شریک کړئ', verified: 'باوري', partner: 'کلینیک لرئ؟ له Sahulat سره یوځای شئ', partnerSub: 'خپل ډاکټر وړیا ولیکئ، هر سهار یو ټپ — ناروغان پخپله راځي.', join: 'پارټنر جوړ شئ', how: 'دا څنګه کار کوي', steps: ['ډاکټر ولټوئ', 'نننی حالت وګورئ', 'ټوکن واخلئ او لاړ شئ'], sample: 'دا نمونه (ټیسټ) معلومات دي — اصلي ډاکټران ژر راځي. له سفر مخکې تصدیق وکړئ.', noResult: 'ډاکټر ونه موندل شو. بل تخصص یا ښار وټاکئ.', back: 'بیرته', authLogin: 'باوري کس یاست؟ کوډ واچوئ', authCode: 'کوډ', authOn: 'باوري حالت چالان دی', authOff: 'بند کړئ', wrong: 'کوډ سم نه دی', updated: 'تازه شو', noUpdate: 'نن تازه معلومات نشته — عادي وخت وګورئ', status: { available: '🟢 نن شته', rush: '🟠 ګڼه ګوڼه', leave: '🔴 نن رخصت', closed: '🔴 بند دی' }, setStatus: 'حالت وټاکئ:' },
  ur: { tagline: 'ہر سہولت، ایک جگہ', search: 'ڈاکٹر، کلینک یا شعبہ تلاش کریں…', cats: { doctors: 'ڈاکٹرز', pharmacy: 'فارمیسی', labs: 'لیب', food: 'کھانا', grocery: 'راشن', services: 'خدمات', offices: 'دفاتر', transport: 'ٹرانسپورٹ' }, soon: 'جلد آ رہا ہے', hero: 'ڈاکٹر آج موجود ہے؟ گھر سے نکلنے سے پہلے دیکھیں', heroSub: 'صرف مجاز کلینک عملہ حالت تازہ کرتا ہے — جھوٹ نہیں۔', availableToday: 'آج موجود', allDoctors: 'تمام ڈاکٹرز', fee: 'فیس', token: 'WhatsApp پر ٹوکن', share: 'شیئر کریں', verified: 'تصدیق شدہ', partner: 'کلینک ہے؟ Sahulat سے جڑیں', partnerSub: 'اپنا ڈاکٹر مفت درج کریں، ہر صبح ایک ٹیپ — مریض خود آئیں گے۔', join: 'پارٹنر بنیں', how: 'یہ کیسے کام کرتا ہے', steps: ['ڈاکٹر تلاش کریں', 'آج کی حالت دیکھیں', 'اپائنٹمنٹ بک کریں اور جائیں'], sample: 'یہ نمونہ (ٹیسٹ) معلومات ہیں — اصل ڈاکٹرز جلد آ رہے ہیں۔ سفر سے پہلے تصدیق کریں۔', noResult: 'ڈاکٹر نہیں ملا۔ دوسرا شعبہ یا شہر منتخب کریں۔', back: 'واپس', authLogin: 'مجاز فرد ہیں؟ کوڈ درج کریں', authCode: 'کوڈ', authOn: 'مجاز موڈ آن ہے', authOff: 'بند کریں', wrong: 'کوڈ درست نہیں', updated: 'تازہ ہوا', noUpdate: 'آج تازہ معلومات نہیں — معمول کا وقت دیکھیں', status: { available: '🟢 آج موجود', rush: '🟠 رش ہے', leave: '🔴 آج چھٹی', closed: '🔴 بند ہے' }, setStatus: 'حالت منتخب کریں:', book:'اپائنٹمنٹ بک کریں', myAppts:'میری اپائنٹمنٹس', patientName:'مریض کا نام', phone:'موبائل نمبر', chooseDay:'دن منتخب کریں', chooseTime:'وقت منتخب کریں', reason:'بیماری / وجہ (اختیاری)', confirmBook:'بکنگ پکی کریں', booked:'اپائنٹمنٹ بک ہو گئی!', tokenNo:'ٹوکن نمبر', sendClinic:'کلینک کو WhatsApp پر بھیجیں', cancel:'منسوخ کریں', noAppts:'ابھی کوئی اپائنٹمنٹ نہیں۔ ڈاکٹر منتخب کر کے بک کریں۔', fillAll:'نام، موبائل نمبر، دن اور وقت ضرور منتخب کریں', today:'آج', tomorrow:'کل', feeAtClinic:'فیس کلینک پر ادا کریں', noRatings:'ابھی کوئی ریٹنگ نہیں', arrive:'وقت سے 15 منٹ پہلے پہنچیں', pendingNote:'حتمی تصدیق کلینک WhatsApp پر کرے گا', clinic:'کلینک', cities:'شہر', footerArea:'لوئر دیر • اپر دیر — جلد پورا پاکستان', liveSaved:'☁️ لائیو محفوظ ہو گئی — کلینک سسٹم میں پہنچ گئی', specs:{All:'تمام',Medical:'میڈیکل',Surgery:'سرجری',Children:'بچے',Gyne:'زچگی/گائنی',Eye:'آنکھ',Dental:'دانت'}, cancelledByPatient:'مریض نے منسوخ کی', confirmed:'تصدیق شدہ', pending:'زیرِ التوا', notSaved:'⚠️ لائیو محفوظ نہیں ہوئی — نیٹ چیک کر کے کلینک کو WhatsApp ضرور بھیجیں', leaveToday:'ڈاکٹر آج چھٹی/بند ہے — آج کی بکنگ نہیں، اگلا دن منتخب کریں', duplicate:'اسی ڈاکٹر/دن/وقت کی بکنگ پہلے سے موجود ہے', cancelConfirm:'اپائنٹمنٹ منسوخ کریں؟ نیا وقت چاہیے تو منسوخ کر کے دوبارہ بک کریں۔', consent:'میں رضامند ہوں کہ میرا نام/نمبر کلینک کو تصدیق کے لیے بھیجا جائے اور اس فون میں محفوظ رہے۔', consentErr:'براہ کرم رضامندی پر نشان لگائیں تاکہ کلینک رابطہ کر سکے۔', privacy:'پرائیویسی', terms:'شرائط', reasonHint:'مختصر لکھیں — حساس طبی تفصیل نہ لکھیں۔', cityNames:{Timergara:'تیمرگرہ',Chakdara:'چکدرہ',Balambat:'بلامبٹ', 'Dir Khas':'دیر خاص'} },
  en: { tagline: 'Har sahulat, ek jagah', search: 'Search doctor, clinic or specialty…', cats: { doctors: 'Doctors', pharmacy: 'Pharmacy', labs: 'Labs', food: 'Food', grocery: 'Grocery', services: 'Home Services', offices: 'Offices', transport: 'Transport' }, soon: 'Coming Soon', hero: 'Is the doctor in today? Check before leaving home', heroSub: 'Only authorised clinic staff update status — no lies.', availableToday: 'Available today', allDoctors: 'All Doctors', fee: 'Fee', token: 'Token on WhatsApp', share: 'Share', verified: 'Verified', partner: 'Run a clinic? Join Sahulat', partnerSub: 'List your doctor free. One tap each morning — patients come to you.', join: 'Become a Partner', how: 'How it works', steps: ['Find a doctor', 'Check today’s status', 'Book appointment & go'], sample: 'Sample (test) data — real doctors coming soon. Please confirm before travelling.', noResult: 'No doctor found. Try another specialty or city.', back: 'Back', authLogin: 'Authorised? Enter code', authCode: 'Code', authOn: 'Authorised mode on', authOff: 'Turn off', wrong: 'Wrong code', updated: 'Updated', noUpdate: 'No fresh update today — see normal timing', status: { available: '🟢 Available today', rush: '🟠 Rush / busy', leave: '🔴 On leave today', closed: '🔴 Closed' }, setStatus: 'Set status:', book:'Book Appointment', myAppts:'My Appointments', patientName:'Patient name', phone:'Mobile number', chooseDay:'Choose day', chooseTime:'Choose time', reason:'Problem / reason (optional)', confirmBook:'Confirm Booking', booked:'Appointment booked!', tokenNo:'Token No.', sendClinic:'Send to clinic on WhatsApp', cancel:'Cancel', noAppts:'No appointments yet. Pick a doctor and book.', fillAll:'Please fill name, mobile, day and time', today:'Today', tomorrow:'Tomorrow', feeAtClinic:'Pay fee at clinic', noRatings:'No ratings yet', arrive:'Arrive 15 minutes early', pendingNote:'Clinic will confirm finally on WhatsApp', clinic:'Clinic', cities:'Cities', footerArea:'Lower Dir • Upper Dir — whole Pakistan soon', liveSaved:'☁️ Live saved — reached the clinic system', specs:{All:'All',Medical:'Medical',Surgery:'Surgery',Children:'Children',Gyne:'Gyne',Eye:'Eye',Dental:'Dental'}, cancelledByPatient:'Cancelled by patient', confirmed:'Confirmed', pending:'Pending', notSaved:'⚠️ Not saved live — check internet and send WhatsApp to clinic', leaveToday:'Doctor is on leave/closed today — pick next day', duplicate:'You already booked this doctor/day/time', cancelConfirm:'Cancel appointment? To reschedule, cancel and book again.', consent:'I agree my name/number will be sent to the clinic for confirmation and saved on this phone.', consentErr:'Please tick consent so the clinic can contact you.', privacy:'Privacy', terms:'Terms', reasonHint:'Keep it brief — do not write sensitive medical details.', cityNames:{Timergara:'Timergara',Chakdara:'Chakdara',Balambat:'Balambat','Dir Khas':'Dir Khas'} },
}

const statusStyle = {
  available: 'bg-[#e3f2ea] text-[#0f7a5c]',
  rush: 'bg-[#fbeedd] text-[#8a4b04]',
  leave: 'bg-[#fbe7e4] text-[#c0392b]',
  closed: 'bg-[#fbe7e4] text-[#c0392b]',
}
const todayKey = (d=new Date()) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`

export default function App() {
  const [lang, setLang] = useState(() => { const saved = localStorage.getItem('ds-lang'); return saved === 'en' ? 'en' : 'ur' })
  const [city, setCity] = useState('Timergara')
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  useEffect(() => { const id = setTimeout(() => setDebouncedQuery(query), 250); return () => clearTimeout(id) }, [query])
  const [spec, setSpec] = useState('All')
  const [doctors, setDoctors] = useState(DOCTORS)
  const [doctorsLoading, setDoctorsLoading] = useState(true)
  const [selected, setSelected] = useState(null)
  const [booking, setBooking] = useState(null)
  const [showMy, setShowMy] = useState(() => location.hash === '#appointments')
  const [appts, setAppts] = useState(() => { try { return JSON.parse(localStorage.getItem('sahulat-appts') || '[]') } catch { return [] } })
  const saveAppts = (a) => { setAppts(a); localStorage.setItem('sahulat-appts', JSON.stringify(a)) }
  const [auth, setAuth] = useState(() => localStorage.getItem('ds-auth') || null)
  const [clinicUser, setClinicUser] = useState(null)
  const [clinicProfile, setClinicProfile] = useState(null)
  const [profileLoading, setProfileLoading] = useState(true)
  const [showClinic, setShowClinic] = useState(() => location.hash === '#clinic' || location.hash === '#admin')
  useEffect(() => { const h = showClinic ? '#clinic' : showMy ? '#appointments' : booking ? '#book' : selected ? '#doctor' : ''; if (location.hash !== h) history.pushState(null, '', h || location.pathname) }, [showClinic, showMy, booking, selected])
  useEffect(() => { const onPop = () => { const h = location.hash; setShowClinic(h === '#clinic' || h === '#admin'); setShowMy(h === '#appointments'); if (h !== '#book') setBooking(null); if (h !== '#doctor' && h !== '#book') setSelected(null) }; addEventListener('popstate', onPop); return () => removeEventListener('popstate', onPop) }, [])
  const t = L[lang] || L.ur
  useEffect(() => { document.title = showClinic ? `${t.clinic} — Sahulat سہولت` : showMy ? `${t.myAppts} — Sahulat سہولت` : booking ? `${t.book} — ${booking.name} | Sahulat` : selected ? `${selected.name} — Sahulat سہولت` : 'Sahulat سہولت — Doctor Appointment in Timergara, Dir | Book Doctor Online' })
  const installT = STRINGS[lang] || STRINGS.ur

  const saveAuth = (a) => { setAuth(a); a ? localStorage.setItem('ds-auth', a) : localStorage.removeItem('ds-auth') }
  const setLangSave = (l) => { setLang(l); localStorage.setItem('ds-lang', l) }
  useEffect(() => { document.documentElement.lang = lang === 'en' ? 'en' : 'ur' }, [lang])

  useEffect(() => {
    // Fast first paint: seed doctors render instantly; live Firebase loads after idle.
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 1200))
    setTimeout(() => setDoctorsLoading(false), 4000)
    idle(async () => {
      const live = await fetchLive('doctors').catch(() => null)
      if (live?.length) setDoctors(live)
      setDoctorsLoading(false)
    })
    let unsub = () => {}
    if (localStorage.getItem('sahulat-clinic') === '1') {
      onClinicUser(async (u) => { setClinicUser(u); setProfileLoading(true); setClinicProfile(u ? await fetchClinicProfile(u.uid) : null); setProfileLoading(false) }).then((f) => { unsub = f })
    }
    return () => unsub()
  }, [])

  const visible = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase()
    return doctors
      .filter((d) => d.city === city)
      .filter((d) => spec === 'All' || d.specialty === spec)
      .filter((d) => !q || `${d.name} ${d.specialty} ${d.hospital}`.toLowerCase().includes(q))
      .sort((a, b) => (a.todayStatus === 'available' ? 0 : 1) - (b.todayStatus === 'available' ? 0 : 1))
  }, [doctors, spec, debouncedQuery, city])

  const updateDoctor = (id, status) => {
    const stamp = { todayStatus: status, updatedAt: new Date().toISOString(), updatedDay: todayKey() }
    setDoctors((ds) => ds.map((d) => (d.id === id ? { ...d, ...stamp } : d)))
    setSelected((s) => (s && s.id === id ? { ...s, ...stamp } : s))
  }

  return (
    <div dir={lang === 'ur' ? 'rtl' : 'ltr'} className="min-h-screen w-full bg-[#f7faf8] text-[#10231b]">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:start-3 focus:top-3 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:font-extrabold focus:text-[#0b3d2e]">{lang === 'ur' ? 'مواد پر جائیں' : 'Skip to content'}</a>
      <header className="sticky top-0 z-20 bg-[#0b3d2e] text-white shadow-md">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center gap-3 px-4 py-2 lg:px-8 lg:py-2">
          <a href="#" onClick={(e) => { e.preventDefault(); setSelected(null) }} className="flex items-center gap-2.5">
            <img src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="Sahulat سہولت logo" width="192" height="192" decoding="async" fetchPriority="high" className="aspect-square h-9 w-9 shrink-0 rounded-lg lg:h-10 lg:w-10" />
            <span className="leading-tight">
              <span className="block text-xl font-extrabold tracking-tight">Sahulat <span className="font-bold text-emerald-200">سہولت</span></span>
              <span className="hidden text-xs text-emerald-100/80 lg:hidden">{t.tagline} • Sahulat</span>
            </span>
          </a>
          <label className="order-3 flex w-full items-center gap-2 rounded-full bg-white px-4 py-2.5 text-[#10231b] lg:order-none lg:w-auto lg:flex-1 lg:max-w-xl">
            <Search size={20} className="shrink-0 text-[#5b6f66]" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.search} aria-label={t.search} className="w-full bg-transparent text-base outline-none" />{query && <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="shrink-0 rounded-full bg-[#eef3f0] px-3 py-1 text-sm font-extrabold">✕</button>}
          </label>
          <div className="relative ml-auto lg:ml-0">
            <MapPin size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#f4c542]" />
            <select value={city} onChange={(e) => setCity(e.target.value)} aria-label="City" className="appearance-none rounded-full bg-white/10 py-2.5 pl-9 pr-8 text-base font-bold text-white outline-none [&>option]:text-black">
              {CITIES.map((c) => <option key={c} value={c}>{t.cityNames[c]}</option>)}
            </select>
            <ChevronDown size={16} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
          </div>
          <button onClick={() => { localStorage.setItem('sahulat-clinic', '1'); onClinicUser(async (u) => { setClinicUser(u); setProfileLoading(true); setClinicProfile(u ? await fetchClinicProfile(u.uid) : null); setProfileLoading(false) }); setShowClinic(true); setShowMy(false); setSelected(null); setBooking(null); window.scrollTo(0,0) }} className="min-h-[44px] shrink-0 rounded-full bg-white/15 px-4 text-base font-extrabold text-white">🔑 {t.clinic}</button>
          <button onClick={() => { setShowMy(true); setShowClinic(false); setSelected(null); setBooking(null); window.scrollTo(0,0) }} className="min-h-[44px] shrink-0 rounded-full bg-[#f4c542] px-4 text-base font-extrabold text-[#10231b]">📅 {t.myAppts}{appts.filter((a) => !a.date || a.date >= todayKey()).length ? ` (${appts.filter((a) => !a.date || a.date >= todayKey()).length})` : ''}</button>
          <div className="flex shrink-0 overflow-hidden rounded-full bg-white/95 text-base font-bold text-[#0b3d2e]" role="group" aria-label="Language">
            {[['ur', 'اردو'], ['en', 'EN']].map(([l, label]) => (
              <button key={l} aria-pressed={lang === l} onClick={() => setLangSave(l)} className={`min-h-[44px] px-3 ${lang === l ? 'bg-[#147a5a] text-white' : ''}`}>{label}</button>
            ))}
          </div>
        </div>
        <nav className="border-t border-white/10" aria-label="Categories">
          <div className="mx-auto flex w-full max-w-7xl gap-2 overflow-x-auto px-4 py-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:px-8">
            {CATEGORIES.map(({ id, icon: Icon, live }) => (
              <button key={id} disabled={!live} onClick={() => setSelected(null)}
                className={`flex min-h-[44px] shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition active:scale-95 lg:text-base ${live ? 'bg-[#f4c542] text-[#10231b]' : 'bg-white/10 text-white/70'}`}>
                <Icon size={19} /> {t.cats[id]}
                {!live && <span className="rounded-full bg-white/15 px-2 py-0.5 text-xs font-semibold">{t.soon}</span>}
              </button>
            ))}
          </div>
        </nav>
      </header>

      <main id="main" className="mx-auto w-full max-w-7xl px-4 pb-28 lg:px-8 lg:pb-16">
        {showClinic ? (
          <ClinicPanel t={t} lang={lang} user={clinicUser} profile={clinicProfile} profileLoading={profileLoading} doctors={doctors} onBack={() => setShowClinic(false)} onStatus={async (id, st) => { updateDoctor(id, st); await updateDoctorStatusLive(id, st) }} />
        ) : booking ? (
          <BookingForm d={booking} t={t} appts={appts} onBack={() => setBooking(null)} onBook={(a) => saveAppts(Array.isArray(a) ? [...a, ...appts.filter((x) => x.id !== a[0].id)] : [a, ...appts])} />
        ) : showMy ? (
          <MyAppointments appts={appts} t={t} onBack={() => setShowMy(false)} onCancel={async (a) => { if (a.docId) await setAppointmentStatus(a.docId, 'cancelled-by-patient'); saveAppts(appts.map((x) => x.id === a.id ? { ...x, status: 'cancelled-by-patient' } : x)) }} onRefresh={(id, live) => saveAppts(appts.map((a) => a.id === id ? { ...a, token: live.token, status: live.status } : a))} />
        ) : selected ? (
          <DoctorDetail d={selected} t={t} auth={auth} onBack={() => setSelected(null)} onUpdate={updateDoctor} onBook={() => { setBooking(selected); window.scrollTo(0,0) }} />
        ) : (
          <>
            <section className="mt-4 overflow-hidden rounded-[2rem] bg-[linear-gradient(120deg,#0b3d2e,#147a5a)] px-6 py-7 text-white shadow-lg lg:px-10 lg:py-8">
              <p className="mb-2 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-[#f4c542]"><MapPin size={18} /> {t.cityNames[city]}</p>
              <h1 className="max-w-3xl text-2xl font-extrabold leading-tight lg:text-4xl">{t.hero}</h1>
              <p className="mt-3 max-w-2xl text-lg text-emerald-50/90">{t.heroSub}</p>
              <div className="mt-4 flex flex-wrap gap-2 text-sm font-bold">
                <span className="rounded-full bg-white/15 px-4 py-2">🩺 {doctors.filter((d) => d.todayStatus === 'available' && d.updatedDay === todayKey()).length} {t.availableToday}</span>
                <span className="rounded-full bg-white/15 px-4 py-2">📍 {t.cityNames[city]}</span><span className="rounded-full bg-[#f4c542] px-4 py-2 text-[#10231b]">🎟️ Token booking</span><span className="rounded-full bg-white/15 px-4 py-2">💬 WhatsApp</span>
              </div>
              <button onClick={() => document.getElementById('doctors')?.scrollIntoView({ behavior: 'smooth' })} className="mt-5 min-h-[56px] rounded-full bg-[#f4c542] px-8 text-lg font-extrabold text-[#10231b]">🩺 {t.book}</button>
            </section>

            <div className="mt-5"><InstallBanner t={installT} /></div>

            <p role="note" className="mt-5 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-base font-bold text-amber-900">⚠️ {t.sample}</p>
            <div id="doctors" className="mt-6 flex scroll-mt-36 flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-extrabold">{t.allDoctors} — {t.cityNames[city]}</h2>
            </div>
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Specialty">
              {SPECIALTIES.map((s) => (
                <button key={s} aria-pressed={spec === s} onClick={() => setSpec(s)}
                  className={`min-h-[52px] shrink-0 rounded-full border px-6 text-base font-extrabold shadow-sm transition active:scale-95 ${spec === s ? 'border-[#0b3d2e] bg-[#0b3d2e] text-white' : 'border-[#dbe7e0] bg-white text-[#33463c]'}`}>
                  {t.specs[s]}
                </button>
              ))}
            </div>

            {doctorsLoading ? (
              <section className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-busy="true" aria-label="Loading doctors">
                {[0,1,2,3].map((i) => (
                  <div key={i} className="min-h-[320px] animate-pulse rounded-[2rem] bg-white p-6 shadow-[0_8px_30px_rgba(11,61,46,0.07)] ring-1 ring-[#e6efe9]">
                    <div className="h-16 w-16 rounded-[1.25rem] bg-[#e6efe9]" />
                    <div className="mt-4 h-6 w-3/4 rounded-full bg-[#e6efe9]" />
                    <div className="mt-3 h-5 w-1/2 rounded-full bg-[#eef3f0]" />
                    <div className="mt-3 h-5 w-2/3 rounded-full bg-[#eef3f0]" />
                    <div className="mt-8 h-14 rounded-full bg-[#e6efe9]" />
                  </div>
                ))}
              </section>
            ) : visible.length === 0 ? (
              <div className="mt-8 rounded-3xl bg-white p-8 text-center shadow-sm">
                <p className="text-5xl" aria-hidden>🩺</p>
                <p className="mt-3 text-lg font-bold text-[#33463c]">{t.noResult}</p>
                <button onClick={() => { setQuery(''); setSpec('All') }} className="mt-4 min-h-[52px] rounded-full bg-[#147a5a] px-7 text-base font-extrabold text-white active:scale-95">{t.allDoctors}</button>
              </div>
            ) : (
              <section className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {visible.map((d) => (
                  <DoctorCard key={d.id} d={d} t={t} onBook={() => { setBooking(d); window.scrollTo(0,0) }} onOpen={() => { setSelected(d); window.scrollTo(0, 0) }} />
                ))}
              </section>
            )}

            <section className="mt-12">
              <h2 className="text-2xl font-extrabold">{t.how}</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                {t.steps.map((s, i) => (
                  <div key={s} className="rounded-3xl bg-white p-6 shadow-sm">
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#e3f2ea] text-xl font-extrabold text-[#0f7a5c]">{i + 1}</span>
                    <p className="mt-3 text-lg font-bold">{s}</p>
                  </div>
                ))}
              </div>
            </section>

            <section className="mt-12" aria-label="FAQ">
              <h2 className="text-2xl font-extrabold">{lang === 'ur' ? 'اکثر پوچھے جانے والے سوالات' : 'Frequently asked questions'}</h2>
              <div className="mt-4 space-y-3">
                {(lang === 'ur' ? [
                  ['Sahulat par appointment kaise book karoon?', 'Apna shehar (Timergara, Chakdara, Balambat ya Dir Khas) aur shoba chunein, doctor par tap karein, din aur waqt muntakhib karke naam aur mobile number likhein. Token mil jayega, aur clinic WhatsApp par final tasdeeq karega.'],
                  ['Kya ye asal doctors hain?', 'Filhal listings sample (test) data hain taake system samajh aaye. Asal clinics jald shamil ho rahe hain — safar se pehle hamesha tasdeeq karein.'],
                  ['Doctor aaj mojood hai, ye kaise pata chale?', 'Sirf majaz (authorised) clinic amla aaj ki halat update karta hai: aaj mojood, rush, chutti ya band. Agar aaj ki update na ho to mamool ka waqt dikhai deta hai.'],
                  ['Mera clinic Sahulat par kaise aaye?', 'Upar "کلینک" button se register karein ya neeche diye gaye WhatsApp button se rabta karein. Manzoori ke baad aap ko apna dashboard milega jahan se roz ki halat, tokens aur appointments manage hongi.'],
                ] : [
                  ['How do I book a doctor appointment on Sahulat?', 'Pick your city (Timergara, Chakdara, Balambat or Dir Khas) and specialty, tap a doctor, choose a day and time, and enter your name and mobile number. You get a token, and the clinic confirms finally on WhatsApp.'],
                  ['Are these real doctors?', 'Listings are currently sample (test) data so people can learn the system. Real clinics are onboarding soon — always confirm before travelling.'],
                  ['How do I know if the doctor is in today?', 'Only authorised clinic staff update today\u2019s status: available, rush, on leave or closed. If there is no fresh update today, the normal timing is shown instead.'],
                  ['How can my clinic join Sahulat?', 'Register with the Clinic button at the top, or contact us on WhatsApp below. After approval you get a dashboard to manage daily status, tokens and appointments.'],
                ]).map(([q, a]) => (
                  <details key={q} className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-[#e2ece6]">
                    <summary className="cursor-pointer text-lg font-extrabold">{q}</summary>
                    <p className="mt-2 text-base leading-relaxed text-[#33463c]">{a}</p>
                  </details>
                ))}
              </div>
            </section>

            <section className="mt-10 flex flex-col items-start gap-4 rounded-3xl bg-[#10231b] px-6 py-8 text-white lg:flex-row lg:items-center lg:px-12">
              <div className="flex-1">
                <h2 className="text-2xl font-extrabold lg:text-3xl">{t.partner}</h2>
                <p className="mt-2 text-lg text-white/80">{t.partnerSub}</p>
              </div>
              <a href={`https://wa.me/923209351474?text=${encodeURIComponent('Assalam-o-Alaikum, main apna clinic Sahulat par list karna chahta hoon.')}`} target="_blank" rel="noreferrer"
                className="flex min-h-[56px] items-center gap-2 rounded-full bg-[#f4c542] px-7 text-lg font-extrabold text-[#10231b]">
                <BadgeCheck size={22} /> {t.join}
              </a>
            </section>

          </>
        )}
      </main>

      <footer className="bg-[#0b3d2e] pb-24 text-emerald-50 lg:pb-0">
        <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-10 sm:grid-cols-3 lg:px-8">
          <div>
            <p className="text-xl font-extrabold">Sahulat سہولت</p>
            <p className="mt-2 text-emerald-100/80">{t.tagline}. {t.footerArea}.</p>
          </div>
          <div>
            <p className="font-extrabold">{t.cats.doctors}</p>
            <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-emerald-100/80">{SPECIALTIES.slice(1).map((x) => <button key={x} onClick={() => { setSpec(x); setSelected(null); setShowMy(false); setShowClinic(false); window.scrollTo(0, 0) }} className="underline-offset-4 hover:underline">{t.specs[x]}</button>)}</p>
          </div>
          <div>
            <p className="font-extrabold">{t.cities}</p>
            <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-emerald-100/80">{CITIES.map((x) => <button key={x} onClick={() => { setCity(x); setSelected(null); setShowMy(false); setShowClinic(false); window.scrollTo(0, 0) }} className="underline-offset-4 hover:underline">{t.cityNames[x]}</button>)}</p>
            <p className="mt-3 text-emerald-100/80">اردو | EN</p>
            <p className="mt-3 flex flex-wrap gap-x-3 gap-y-2 font-bold"><a className="underline-offset-4 hover:underline" href={`${import.meta.env.BASE_URL}privacy.html`}>{lang === 'ur' ? 'پرائیویسی' : 'Privacy'}</a><a className="underline-offset-4 hover:underline" href={`${import.meta.env.BASE_URL}terms.html`}>{lang === 'ur' ? 'شرائط و ریفنڈ' : 'Terms & refunds'}</a><a className="underline-offset-4 hover:underline" href={`${import.meta.env.BASE_URL}cookies.html`}>{lang === 'ur' ? 'کوکیز' : 'Cookies'}</a><a className="underline-offset-4 hover:underline" href={`${import.meta.env.BASE_URL}accessibility.html`}>{lang === 'ur' ? 'رسائی' : 'Accessibility'}</a></p>
            <p className="mt-3 font-bold text-[#f4c542]">{lang === 'ur' ? 'ہنگامی صورت میں 1122 پر کال کریں — سہولت ہنگامی خدمت نہیں۔' : 'Emergency? Call 1122 — Sahulat is not an emergency service.'}</p>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-sm text-emerald-100/70">{lang === 'ur' ? '© 2026 سہولت — ہر سہولت، ایک جگہ۔' : '© 2026 Sahulat — Har sahulat, ek jagah.'} {' '}<a href="https://sohail995320.github.io/My-portfolio/" className="font-bold text-emerald-50 underline-offset-4 hover:underline">{lang === 'ur' ? 'بنایا: Sohail Khan — Digital Solutions' : 'Built by Sohail Khan — Digital Solutions'}</a></div>
      </footer>
      <nav aria-label="Mobile" className="fixed inset-x-3 bottom-3 z-30 flex items-stretch justify-around gap-1 rounded-full bg-white/95 p-2 shadow-[0_12px_40px_rgba(11,61,46,0.25)] ring-1 ring-[#e6efe9] backdrop-blur lg:hidden">
        <button onClick={() => { setShowClinic(false); setShowMy(false); setSelected(null); setBooking(null); window.scrollTo(0,0) }} className={`flex min-h-[56px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-sm font-extrabold ${!showClinic && !showMy ? 'bg-[#0b3d2e] text-white' : 'text-[#33463c]'}`}><Home size={22} />{lang==='ur'?'ہوم':'Home'}</button>
        <button onClick={() => { setShowClinic(false); setShowMy(false); setSelected(null); setBooking(null); setTimeout(()=>document.getElementById('doctors')?.scrollIntoView({behavior:'smooth'}),50) }} className="flex min-h-[56px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-sm font-extrabold text-[#33463c]"><Stethoscope size={22} />{t.cats.doctors}</button>
        <button onClick={() => { setShowMy(true); setShowClinic(false); setSelected(null); setBooking(null); window.scrollTo(0,0) }} className={`flex min-h-[56px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-sm font-extrabold ${showMy ? 'bg-[#0b3d2e] text-white' : 'text-[#33463c]'}`}><CalendarDays size={22} />{lang==='ur'?'اپائنٹمنٹ':'Bookings'}</button>
        <button onClick={() => { localStorage.setItem('sahulat-clinic','1'); onClinicUser(async (u)=>{ setClinicUser(u); setProfileLoading(true); setClinicProfile(u?await fetchClinicProfile(u.uid):null); setProfileLoading(false) }); setShowClinic(true); setShowMy(false); setSelected(null); setBooking(null); window.scrollTo(0,0) }} className={`flex min-h-[56px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-sm font-extrabold ${showClinic ? 'bg-[#0b3d2e] text-white' : 'text-[#33463c]'}`}><ShieldCheck size={22} />{t.clinic}</button>
      </nav>
    </div>
  )
}

function DoctorCard({ d, t, onOpen, onBook }) {
  const fresh = d.updatedDay === todayKey()
  return (
    <article className="flex min-h-[320px] flex-col overflow-hidden rounded-[2rem] bg-white shadow-[0_8px_30px_rgba(11,61,46,0.07)] ring-1 ring-[#e6efe9] transition hover:shadow-[0_12px_36px_rgba(11,61,46,0.12)]">
      <button onClick={onOpen} className="flex flex-1 flex-col p-6 text-left">
        <span className="flex items-start justify-between gap-2">
          <span className="flex aspect-square h-16 w-16 shrink-0 items-center justify-center rounded-[1.25rem] bg-[linear-gradient(135deg,#0b3d2e,#147a5a)] text-xl font-extrabold text-white" aria-hidden>{d.name.replace(/^Dr\.?\s*/i,'').split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase() || '🩺'}</span>
          <span className={`rounded-full px-3 py-1 text-sm font-extrabold ${statusStyle[d.todayStatus] || statusStyle.available}`}>{d.updatedDay === todayKey() ? (t.status[d.todayStatus] || d.todayStatus) : '⚪ ' + t.noUpdate}</span>
        </span>
        <span className="mt-4 text-xl font-extrabold leading-snug">{d.name}</span>
        <span className="mt-1 flex items-center gap-1.5 text-base text-[#5b6f66]"><MapPin size={16} /> {d.hospital}</span>
        <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-base text-[#33463c]">
          <span className="font-bold text-[#0f7a5c]">{t.specs[d.specialty] || d.specialty}</span>
          <span className="flex items-center gap-1"><CalendarDays size={16} /> {d.days}</span>
          <span className="flex items-center gap-1"><Clock size={16} /> {d.timing}</span>
        </span>
        <span className="mt-2 flex items-center gap-1 text-base"><Star size={16} className="fill-[#f4c542] text-[#f4c542]" /> {d.rating ? <b>{d.rating}{d.ratingCount ? ` (${d.ratingCount})` : ''}</b> : <span className="text-[#5b6f66]">{t.noRatings}</span>}{d.fee ? <span className="text-[#5b6f66]">• {t.fee} Rs {d.fee}</span> : null}</span>
        <span className="mt-2 text-sm text-[#5b6f66]">{d.sample ? '⚠️ ' + t.sample : fresh && (d.approved || d.verified) ? `✔ ${t.verified} • ${t.updated} ${new Date(d.updatedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : fresh ? `${t.updated} ${new Date(d.updatedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : ''}</span>
      </button>
      <div className="mt-auto flex gap-2.5 p-4 pt-1">
        <button onClick={onBook} className="flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-full bg-[#147a5a] text-base font-extrabold text-white transition active:scale-[0.98]">
          <CalendarDays size={20} /> {t.book}
        </button>
        <a href={`https://wa.me/?text=${encodeURIComponent(`${d.name} — ${d.hospital}, ${d.days} ${d.timing}. ${fresh ? t.status[d.todayStatus] : t.noUpdate}. Sahulat: https://sohail995320.github.io/sahulat/`)}`} target="_blank" rel="noreferrer" aria-label={t.share}
          className="flex min-h-[56px] w-14 items-center justify-center rounded-full bg-[#e3f2ea] text-[#0b3d2e]">
          <Share2 size={20} />
        </a>
      </div>
    </article>
  )
}

function DoctorDetail({ d, t, auth, onBack, onUpdate, onBook }) {
  const fresh = d.updatedDay === todayKey()
  return (
    <div className="mx-auto mt-5 max-w-3xl">
      <button onClick={onBack} className="flex min-h-[52px] items-center gap-2 rounded-2xl bg-white px-4 text-lg font-bold shadow-sm"><ArrowLeft size={22} /> {t.back}</button>
      <article className="mt-4 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-[#e2ece6] lg:p-10">
        <div className="flex items-start justify-between gap-3">
          <span className="flex h-20 w-20 items-center justify-center rounded-3xl bg-[#e0f2f2] text-5xl" aria-hidden>🩺</span>
          <span className={`rounded-full px-4 py-1.5 text-base font-extrabold ${statusStyle[d.todayStatus]}`}>{d.updatedDay === todayKey() ? t.status[d.todayStatus] : '⚪ ' + t.noUpdate}</span>
        </div>
        <h2 className="mt-4 text-3xl font-extrabold leading-tight">{d.name}</h2>
        <p className="mt-2 flex items-center gap-2 text-lg text-[#5b6f66]"><MapPin size={20} /> {d.hospital}</p>
        <div className="mt-5 grid gap-3 text-lg sm:grid-cols-2">
          <p className="rounded-2xl bg-[#f4f7f5] p-4"><b>{t.specs[d.specialty] || d.specialty}</b></p>
          <p className="flex items-center gap-2 rounded-2xl bg-[#f4f7f5] p-4"><CalendarDays size={20} /> {d.days}</p>
          <p className="flex items-center gap-2 rounded-2xl bg-[#f4f7f5] p-4"><Clock size={20} /> {d.timing}</p>
          <p className="flex items-center gap-2 rounded-2xl bg-[#f4f7f5] p-4"><Star size={20} className="fill-[#f4c542] text-[#f4c542]" /> {d.rating ? <b>{d.rating}{d.ratingCount ? ` (${d.ratingCount})` : ''}</b> : <span className="text-[#5b6f66]">{t.noRatings}</span>}{d.fee ? ` • ${t.fee} Rs ${d.fee}` : ''}</p>
        </div>
        <p className="mt-4 text-base text-[#5b6f66]">{d.sample ? '⚠️ ' + t.sample : fresh && (d.approved || d.verified) ? `✔ ${t.verified} • ${t.updated} ${new Date(d.updatedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : fresh ? `${t.updated} ${new Date(d.updatedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : ''}</p>
        <button onClick={onBook} className="mt-6 flex min-h-[64px] w-full items-center justify-center gap-2 rounded-2xl bg-[#147a5a] text-xl font-extrabold text-white">
          <CalendarDays size={24} /> {t.book}
        </button>
      </article>
    </div>
  )
}



function slotMinutes(sl) { if (sl === 'Walk-in') return 0; const m = String(sl).match(/(\d+):(\d+) (AM|PM)/); return m ? ((+m[1] % 12) + (m[3] === 'PM' ? 12 : 0)) * 60 + (+m[2]) : 9999 }
function slotsFor(d) {
  const raw = String(d.timing || '')
  const ur = raw.match(/(صبح|شام|دوپہر)?\s*(\d+)(?::(\d+))?\s*(?:تا|-|–)\s*(صبح|شام|دوپہر)?\s*(\d+)(?::(\d+))?/)
  const m24 = raw.match(/(\d{1,2}):(\d{2})\s*[-–]\s*(\d{1,2}):(\d{2})/)
  const m1 = raw.match(/(\d+)(?::(\d+))?\s*[-–]\s*(\d+)(?::(\d+))?\s*(am|pm)/i)
  const m = raw.match(/(\d+)(?::(\d+))?\s*(am|pm)\s*[\u2013-]\s*(\d+)(?::(\d+))?\s*(am|pm)/i)
  let start = 9 * 60, end = 14 * 60
  if (m24 && +m24[1] > 12) { start = +m24[1] * 60 + +m24[2]; end = +m24[3] * 60 + +m24[4] }
  else if (ur && /[\u0600-\u06FF]/.test(raw)) { const conv=(w,h)=>{h=+h%12; return (w==='شام'||w==='دوپہر'?h+12:h)*60}; start=conv(ur[1],ur[2])+(+(ur[3]||0)); end=conv(ur[4]||ur[1],ur[5])+(+(ur[6]||0)); if(end<=start)end+=12*60 }
  else if (m1 && !m) { const ap=m1[5].toLowerCase()==='pm'?12:0; start=((+m1[1]%12)+ap)*60+(+(m1[2]||0)); end=((+m1[3]%12)+ap)*60+(+(m1[4]||0)); if(end<=start)start-=12*60 }
  else if (m) {
    start = ((+m[1] % 12) + (m[3].toLowerCase() === 'pm' ? 12 : 0)) * 60 + (+(m[2] || 0))
    end = ((+m[4] % 12) + (m[6].toLowerCase() === 'pm' ? 12 : 0)) * 60 + (+(m[5] || 0))
    if (end <= start) end += 12 * 60
  }
  const out = []
  for (let t = start; t < end; t += 30) {
    const h = Math.floor(t / 60) % 24, min = t % 60
    const hh = h % 12 === 0 ? 12 : h % 12
    out.push(`${hh}:${String(min).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`)
  }
  return out
}

const DAYMAP = { sun:0, mon:1, tue:2, wed:3, thu:4, fri:5, sat:6, 'اتوار':0, 'پیر':1, 'منگل':2, 'بدھ':3, 'جمعرات':4, 'جمعہ':5, 'ہفتہ':6 }
function doctorWeekdays(d) {
  const raw = String(d.days || '').toLowerCase()
  if (/daily|every day|روزانہ|ہر دن/.test(raw)) return [0,1,2,3,4,5,6]
  const keys = Object.keys(DAYMAP).filter((k) => raw.includes(k))
  if (!keys.length) return [0,1,2,3,4,5,6]
  if (keys.length === 2 && /[-–]|\bto\b|تا/.test(raw)) { const a=DAYMAP[keys[0]], b=DAYMAP[keys[1]], out=[]; for(let i=a;;i=(i+1)%7){out.push(i); if(i===b)break} return out }
  return [...new Set(keys.map((k) => DAYMAP[k]))]
}
function BookingForm({ d, t, appts = [], onBack, onBook }) {
  const allowed = doctorWeekdays(d)
  const blockedToday = d.updatedDay === todayKey() && ['leave','closed'].includes(d.todayStatus)
  const days = [0,1,2,3,4,5,6].map((n) => { const dt = new Date(); dt.setDate(dt.getDate() + n); return dt }).filter((dt) => allowed.includes(dt.getDay()) && !(blockedToday && todayKey(dt) === todayKey()))
  const [name, setName] = useState(() => { const v = localStorage.getItem('sahulat-name') || ''; return v === 'Token Test' ? '' : v })
  const [phone, setPhone] = useState(() => { const v = localStorage.getItem('sahulat-phone') || ''; return v.replace(/\D/g,'') === '03001234567' ? '' : v })
  const [day, setDay] = useState(0)
  const [slot, setSlot] = useState('')
  const [reason, setReason] = useState('')
  const [err, setErr] = useState('')
  const [done, setDone] = useState(null)
  const [busy, setBusy] = useState(false)
  const [consent, setConsent] = useState(false)
  const dayLabel = (dt) => { const diff = Math.round((new Date(todayKey(dt)) - new Date(todayKey())) / 864e5); return `${diff === 0 ? t.today : diff === 1 ? t.tomorrow : ''} ${dt.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })}`.trim() }
  const confirm = async () => { if (busy) return
    if (!name.trim() || phone.replace(/\D/g, '').length < 10 || !slot || !days[day]) { setErr(t.fillAll); return }
    if (!consent) { setErr(t.consentErr || 'Please tick consent so the clinic can contact you.'); return }
    if (appts.some((a) => a.doctorId === d.id && a.date === todayKey(days[day]) && a.slot === slot && !String(a.status||'').startsWith('cancelled'))) { setErr(t.duplicate); return }
    setBusy(true); setErr('')
    localStorage.setItem('sahulat-name', name.trim()); localStorage.setItem('sahulat-phone', phone.trim())
    const appt = { id: Date.now(), token: 'S-' + String(Date.now()).slice(-4), doctorId: d.id, doctor: d.name, hospital: d.hospital, specialty: d.specialty, fee: d.fee || '', name: name.trim(), phone: phone.trim(), date: todayKey(days[day]), clinicWhatsapp: d.whatsapp || '', dateLabel: dayLabel(days[day]), slot, reason: reason.trim(), status: 'pending' }
    const docId = await submitAppointment(appt).catch(() => false)
    const final = docId ? { ...appt, docId, live: true } : { ...appt, live: false }
    onBook(final); setDone(final); setBusy(false); window.scrollTo(0, 0)
  }
  if (done) return (
    <div className="mx-auto mt-5 max-w-2xl">
      <div className="rounded-3xl bg-white p-6 text-center shadow-sm ring-1 ring-[#e2ece6] lg:p-10">
        <p className="text-6xl">✅</p>
        <h2 className="mt-3 text-3xl font-extrabold">{t.booked}</h2>
        <p className="mt-4 inline-block rounded-2xl bg-[#e3f2ea] px-6 py-3 text-2xl font-extrabold text-[#0b3d2e]">{t.tokenNo} {done.token}</p>
        <div className="mt-5 space-y-1 text-lg">
          <p><b>{done.doctor}</b> — {done.hospital}</p>
          <p>📅 {done.dateLabel} • 🕐 {done.slot}</p>
          <p>👤 {done.name} • 📱 {done.phone}</p>
          {done.fee ? <p>{t.fee} Rs {done.fee} — {t.feeAtClinic}</p> : <p>{t.feeAtClinic}</p>}
          <p className="text-[#5b6f66]">{t.arrive}. {t.pendingNote}.</p>
          {done.live ? <p className="font-bold text-[#0f7a5c]">{t.liveSaved}</p> : <p className="font-extrabold text-[#c0392b]">{t.notSaved}</p>}
        </div>
        <a href={`https://wa.me/${String(done.clinicWhatsapp||'').replace(/\D/g,'').replace(/^0/,'92')}?text=${encodeURIComponent(`Assalam-o-Alaikum, Sahulat appointment: Token ${done.token}, ${done.doctor} (${done.hospital}), ${done.dateLabel} ${done.slot}, Patient: ${done.name}, Mobile: ${done.phone}${done.reason ? ', Masla: ' + done.reason : ''}. Baraye meharbani confirm karein.`)}`} target="_blank" rel="noreferrer"
          className="mt-6 flex min-h-[60px] items-center justify-center gap-2 rounded-2xl bg-[#147a5a] text-lg font-extrabold text-white"><MessageCircle size={22} /> {t.sendClinic}</a>
        <button onClick={onBack} className="mt-3 min-h-[56px] w-full rounded-2xl bg-[#e3f2ea] text-lg font-extrabold text-[#0b3d2e]">{t.back}</button>
      </div>
    </div>
  )
  return (
    <div className="mx-auto mt-5 max-w-2xl">
      <button onClick={onBack} className="flex min-h-[52px] items-center gap-2 rounded-2xl bg-white px-4 text-lg font-bold shadow-sm"><ArrowLeft size={22} /> {t.back}</button>
      <div className="mt-4 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-[#e2ece6]">
        <h2 className="text-2xl font-extrabold">📅 {t.book}</h2>
        <p className="mt-1 text-lg"><b>{d.name}</b> — {d.hospital} • {d.days} • {d.timing}{d.fee ? ` • ${t.fee} Rs ${d.fee}` : ''}</p>
        <label htmlFor="bk-name" className="mt-5 block text-base font-extrabold">{t.patientName}</label>
        <input id="bk-name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className="mt-1 min-h-[56px] w-full rounded-2xl border border-[#dbe7e0] px-4 text-lg outline-none" />
        <label htmlFor="bk-phone" className="mt-4 block text-base font-extrabold">{t.phone}</label>
        <input id="bk-phone" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="03xx-xxxxxxx" className="mt-1 min-h-[56px] w-full rounded-2xl border border-[#dbe7e0] px-4 text-lg outline-none" />
        {blockedToday && <p className="mt-4 rounded-2xl bg-[#fbe7e4] p-3 font-extrabold text-[#c0392b]">🔴 {t.leaveToday}</p>}<p className="mt-5 text-base font-extrabold">{t.chooseDay}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {days.map((dt, i) => <button key={i} aria-pressed={day === i} onClick={() => setDay(i)} className={`min-h-[52px] rounded-full px-5 text-base font-extrabold ${day === i ? 'bg-[#0b3d2e] text-white' : 'bg-[#eef3f0] text-[#33463c]'}`}>{dayLabel(dt)}</button>)}
        </div>
        <p className="mt-5 text-base font-extrabold">{t.chooseTime}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {slotsFor(d).map((sl) => { const past = todayKey(days[day]) === todayKey() && slotMinutes(sl) <= new Date().getHours()*60 + new Date().getMinutes(); return <button key={sl} aria-pressed={slot === sl} disabled={past} onClick={() => setSlot(sl)} className={`min-h-[52px] rounded-full px-4 text-base font-extrabold ${past ? 'bg-[#f1f1f1] text-[#5f6b64] line-through' : slot === sl ? 'bg-[#147a5a] text-white' : 'bg-[#eef3f0] text-[#33463c]'}`}>{sl}</button> })}
        </div>
        <label htmlFor="bk-reason" className="mt-5 block text-base font-extrabold">{t.reason}</label>
        <input id="bk-reason" aria-describedby="bk-reason-hint" value={reason} onChange={(e) => setReason(e.target.value)} className="mt-1 min-h-[56px] w-full rounded-2xl border border-[#dbe7e0] px-4 text-lg outline-none" /><p id="bk-reason-hint" className="mt-1 text-sm text-[#5b6f66]">{t.reasonHint}</p>
        <label className="mt-5 flex min-h-[52px] cursor-pointer items-start gap-3 rounded-2xl bg-[#f4f7f5] p-4 text-base font-bold"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-6 w-6 shrink-0 accent-[#147a5a]" /><span>{t.consent} <a className="text-[#0f7a5c] underline" target="_blank" rel="noreferrer" href={`${import.meta.env.BASE_URL}privacy.html`}>{t.privacy}</a> • <a className="text-[#0f7a5c] underline" target="_blank" rel="noreferrer" href={`${import.meta.env.BASE_URL}terms.html`}>{t.terms}</a></span></label>
        {err && <p role="alert" className="mt-3 font-bold text-[#c0392b]">{err}</p>}
        <button disabled={busy} onClick={confirm} className="mt-6 min-h-[64px] disabled:opacity-60 w-full rounded-2xl bg-[#147a5a] text-xl font-extrabold text-white">✅ {t.confirmBook}</button>
        <p className="mt-3 text-center text-base text-[#5b6f66]">{t.feeAtClinic} • {t.pendingNote}</p>
      </div>
    </div>
  )
}

function MyAppointments({ appts, t, onBack, onCancel, onRefresh }) {
  useEffect(() => { appts.forEach(async (a) => { if (a.docId) { const live = await fetchAppointment(a.docId); if (live && (live.token !== a.token || live.status !== a.status)) onRefresh(a.id, live) } }) }, [])
  return (
    <div className="mx-auto mt-5 max-w-2xl">
      <button onClick={onBack} className="flex min-h-[52px] items-center gap-2 rounded-2xl bg-white px-4 text-lg font-bold shadow-sm"><ArrowLeft size={22} /> {t.back}</button>
      <h2 className="mt-4 text-2xl font-extrabold">📅 {t.myAppts}</h2>
      {appts.length === 0 ? <p className="mt-4 rounded-3xl bg-white p-8 text-center text-lg text-[#5b6f66] shadow-sm">{t.noAppts}</p> : (
        <div className="mt-4 space-y-3">
          {[...appts].sort((x,y)=>String(y.date||'').localeCompare(String(x.date||''))).map((a) => { const expired = a.date && a.date < todayKey(); return (
            <article key={a.id} className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-[#e2ece6]">
              <p className="flex flex-wrap items-center justify-between gap-2"><b className="text-lg">{a.doctor}</b><span className="rounded-full bg-[#e3f2ea] px-3 py-1 font-extrabold text-[#0b3d2e]">{t.tokenNo} {a.token}</span></p>
              <p className="mt-1 text-base text-[#33463c]">{a.hospital} • 📅 {a.dateLabel} • 🕐 {a.slot}</p>
              <p className="text-base text-[#5b6f66]">👤 {a.name} • 📱 {a.phone}</p>{expired && <p className="mt-1 font-extrabold text-[#5b6f66]">⌛ Expired / گزر چکی</p>}{a.status && <p className={`mt-1 font-extrabold ${a.status.startsWith('cancelled') ? 'text-[#c0392b]' : a.status === 'confirmed' ? 'text-[#0f7a5c]' : 'text-[#8a4b04]'}`}>{a.status === 'cancelled-by-patient' ? '❌ ' + t.cancelledByPatient : a.status === 'confirmed' ? '✅ ' + t.confirmed : '⏳ ' + t.pending}</p>}
              {!expired && <div className="mt-3 flex gap-2">
                <a href={`https://wa.me/${String(a.clinicWhatsapp||'').replace(/\D/g,'').replace(/^0/,'92')}?text=${encodeURIComponent(`Assalam-o-Alaikum, Sahulat appointment: Token ${a.token}, ${a.doctor} (${a.hospital}), ${a.dateLabel} ${a.slot}, Patient: ${a.name}, Mobile: ${a.phone}. Baraye meharbani confirm karein.`)}`} target="_blank" rel="noreferrer" className="flex min-h-[52px] flex-1 items-center justify-center gap-2 rounded-2xl bg-[#147a5a] font-extrabold text-white"><MessageCircle size={20} /> WhatsApp</a>
                <button onClick={() => { if (confirm(t.cancelConfirm)) onCancel(a) }} className="min-h-[52px] rounded-2xl bg-[#fbe7e4] px-5 font-extrabold text-[#c0392b]">{t.cancel}</button>
              </div>}
            </article>
          ) })}
        </div>
      )}
    </div>
  )
}



const CL = {
  ur: { title:'کلینک لاگ اِن', sub:'صرف مجاز کلینک عملہ کے لیے', email:'ای میل', password:'پاس ورڈ', login:'لاگ اِن کریں', register:'نیا کلینک / ڈاکٹر رجسٹر کریں', clinicType:'کلینک', doctorType:'انفرادی ڈاکٹر', practiceName:'پریکٹس / جگہ کا نام', haveAccount:'پہلے سے اکاؤنٹ ہے؟ لاگ اِن کریں', clinicName:'کلینک کا نام', doctorName:'ڈاکٹر کا نام', specialty:'شعبہ', city:'شہر', address:'کلینک کا پتہ', whatsapp:'کلینک واٹس ایپ نمبر', fee:'فیس (روپے)', days:'دن (مثلاً: پیر تا ہفتہ)', timing:'اوقات (مثلاً: شام 4 تا 9)', confirmPassword:'پاس ورڈ دوبارہ لکھیں', submitReg:'رجسٹریشن جمع کریں', regDone:'رجسٹریشن جمع ہو گئی!', regDoneSub:'Sahulat ٹیم جانچ کر کے آپ کا کلینک فعال کرے گی۔ منظوری کے بعد اسی ای میل/پاس ورڈ سے لاگ اِن کریں۔', pending:'منظوری باقی ہے', pendingSub:'آپ کا اکاؤنٹ ابھی کسی ڈاکٹر سے منسلک نہیں۔ Admin منظوری کے بعد ڈیش بورڈ کھلے گا۔', logout:'لاگ آؤٹ', fillAll:'تمام خانے پُر کریں اور پاس ورڈ ملائیں', appointments:'اپائنٹمنٹس', noAppts:'ابھی کوئی اپائنٹمنٹ نہیں۔', confirm:'تصدیق کریں', cancel:'منسوخ', greeting:'السلام علیکم', accountId:'اکاؤنٹ آئی ڈی', errWhatsapp:'واٹس ایپ نمبر مکمل لکھیں — کم از کم 10 ہندسے (مثلاً 03xx-xxxxxxx)', errPassword:'پاس ورڈ کم از کم 6 حروف اور دونوں ایک جیسے ہوں', errEmail:'درست ای میل لکھیں', emailPh:'example@gmail.com', passHint:'محفوظ پاس ورڈ: 8+ حروف، بڑے+چھوٹے حروف، ہندسہ اور نشان (مثلاً Sahulat@2026)', passPh:'•••••••• (8+ حروف)', show:'دکھائیں', hide:'چھپائیں', tokenSettings:'ٹوکن نمبر خود منتخب کریں', tokenPrefix:'ٹوکن حرف (مثلاً A)', nextToken:'اگلا ٹوکن نمبر', walkIn:'آنے والے مریض کو ٹوکن دیں', walkInName:'مریض کا نام (اختیاری)', issueToken:'ٹوکن جاری کریں', assignToken:'ٹوکن لگائیں', issued:'ٹوکن جاری ہو گیا', weak:'کمزور', medium:'درمیانہ', strong:'مضبوط', forgot:'پاس ورڈ بھول گئے؟', resetSent:'ای میل پر پاس ورڈ بدلنے کا لنک بھیج دیا', errAuth:'ای میل یا پاس ورڈ درست نہیں', errExists:'یہ ای میل پہلے سے رجسٹر ہے — لاگ اِن کریں', errNet:'نیٹ مسئلہ — دوبارہ کوشش کریں', todayAppts:'آج کی اپائنٹمنٹس', allAppts:'تمام' },
  en: { title:'Clinic Login', sub:'Authorised clinic staff only', email:'Email', password:'Password', login:'Login', register:'Register Clinic / Doctor', clinicType:'Clinic', doctorType:'Individual Doctor', practiceName:'Practice / place name', haveAccount:'Already have an account? Login', clinicName:'Clinic name', doctorName:'Doctor name', specialty:'Specialty', city:'City', address:'Clinic address', whatsapp:'Clinic WhatsApp number', fee:'Fee (Rs)', days:'Days (e.g. Mon–Sat)', timing:'Timing (e.g. 4pm – 9pm)', confirmPassword:'Confirm password', submitReg:'Submit Registration', regDone:'Registration submitted!', regDoneSub:'Sahulat team will verify and activate your clinic. After approval, login with the same email/password.', pending:'Approval pending', pendingSub:'Your account is not linked to a doctor yet. Dashboard opens after admin approval.', logout:'Logout', fillAll:'Fill all fields and match passwords', appointments:'Appointments', noAppts:'No appointments yet.', confirm:'Confirm', cancel:'Cancel', greeting:'Assalam-o-Alaikum', accountId:'Account ID', errWhatsapp:'Enter full WhatsApp number — at least 10 digits (e.g. 03xx-xxxxxxx)', errPassword:'Password must be 6+ characters and both must match', errEmail:'Enter a valid email', emailPh:'example@gmail.com', passHint:'Secure password: 8+ characters, upper+lower letters, a number and a symbol (e.g. Sahulat@2026)', passPh:'•••••••• (8+ characters)', show:'Show', hide:'Hide', tokenSettings:'Assign token numbers yourself', tokenPrefix:'Token letter (e.g. A)', nextToken:'Next token number', walkIn:'Give token to walk-in patient', walkInName:'Patient name (optional)', issueToken:'Issue Token', assignToken:'Assign Token', issued:'Token issued', weak:'Weak', medium:'Medium', strong:'Strong', forgot:'Forgot password?', resetSent:'Password reset link sent to your email', errAuth:'Email or password is incorrect', errExists:'This email is already registered — please login', errNet:'Network problem — try again', todayAppts:"Today's appointments", allAppts:'All' },
}

function ClinicPanel({ t, lang, user, profile, profileLoading, doctors, onBack, onStatus }) {
  const c = CL[lang] || CL.ur
  const [mode, setMode] = useState('login')
  const [showPass, setShowPass] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [appts, setAppts] = useState([])
  const [tokPrefix, setTokPrefix] = useState(() => localStorage.getItem('sahulat-tok-prefix') || 'A')
  const [tokNext, setTokNext] = useState(() => Number(localStorage.getItem('sahulat-tok-next') || 1))
  const [walkName, setWalkName] = useState('')
  const [issued, setIssued] = useState('')
  const saveTok = (pre, nxt) => { setTokPrefix(pre); setTokNext(nxt); localStorage.setItem('sahulat-tok-prefix', pre); localStorage.setItem('sahulat-tok-next', String(nxt)); if (profile?.doctorId) saveTokenSettings(profile.doctorId, pre, nxt) }
  const takeToken = async () => { const live = profile?.doctorId ? await claimClinicToken(profile.doctorId, tokPrefix).catch(() => null) : null; if (live) { setTokNext(live.next); localStorage.setItem('sahulat-tok-next', String(live.next)); return live.token } const tok = `${tokPrefix}-${tokNext}`; saveTok(tokPrefix, tokNext + 1); return tok }
  const [form, setForm] = useState({ providerType:'clinic', clinicName:'', doctorName:'', specialty:'Medical', city:'Timergara', address:'', whatsapp:'', fee:'', days:'', timing:'', confirmPassword:'' })
  const [regDone, setRegDone] = useState(false)
  const [regConsent, setRegConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [onlyToday, setOnlyToday] = useState(true)
  const authErr = (e) => String(e?.code||'').includes('email-already') ? c.errExists : String(e?.code||'').includes('network') ? c.errNet : c.errAuth
  const myDoctor = profile ? doctors.find((d) => d.id === profile.doctorId) : null
  useEffect(() => { if (profile?.doctorId) fetchClinicAppointments(profile.doctorId).then(setAppts) }, [profile?.doctorId])
  const inp = "mt-1 min-h-[56px] w-full rounded-2xl border border-[#dbe7e0] px-4 text-lg outline-none"
  const lab = "mt-4 block font-extrabold"
  const doLogin = async () => { if (busy) return; setBusy(true); setErr(''); try { await clinicSignIn(email.trim(), password) } catch (e) { setErr(authErr(e)) } setBusy(false) }
  const doRegister = async () => {
    if (busy) return; setErr('')
    if (form.whatsapp.replace(/\D/g,'').length < 10) { setErr(c.errWhatsapp); return }
    if (password.length < 6 || password !== form.confirmPassword) { setErr(c.errPassword); return }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) { setErr(c.errEmail); return }
    if (!regConsent) { setErr(lang === 'ur' ? 'براہ کرم شرائط/پرائیویسی سے اتفاق کریں اور درست رجسٹریشن کی تصدیق کریں۔' : 'Please agree to the Terms/Privacy and confirm your registration details are true.'); return }
    if (!form.clinicName.trim() || !form.doctorName.trim() || !form.address.trim() || !form.days.trim() || !form.timing.trim()) { setErr(c.fillAll); return }
    setBusy(true)
    try {
      const u = await clinicSignUp(email.trim(), password)
      const { confirmPassword, ...rest } = form
      const saved = await submitClinicRegistration({ ...rest, email: email.trim(), uid: u.uid })
      if (!saved) { setErr(c.errNet); setBusy(false); return }
      setRegDone(true)
    } catch (e) { setErr(authErr(e)) }
    setBusy(false)
  }
  return (
    <div className="mx-auto mt-5 max-w-2xl">
      <button onClick={onBack} className="flex min-h-[52px] items-center gap-2 rounded-2xl bg-white px-4 text-lg font-bold shadow-sm"><ArrowLeft size={22} /> {t.back}</button>
      <div className="mt-4 rounded-3xl bg-white p-6 shadow-sm ring-1 ring-[#e2ece6]">
        <h2 className="text-2xl font-extrabold">🔑 {mode === 'register' && !user ? c.register : c.title}</h2>
        {!user && mode === 'login' && (
          <>
            <p className="mt-1 text-base text-[#5b6f66]">{c.sub}</p>
            <label htmlFor="cl-email" className={lab}>{c.email}</label>
            <input id="cl-email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} inputMode="email" placeholder={c.emailPh} className={inp} />
            <label htmlFor="cl-password" className={lab}>{c.password}</label>
            <div className="relative"><input id="cl-password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} type={showPass ? 'text' : 'password'} placeholder={c.passPh} className={inp} /><button type="button" onClick={() => setShowPass(!showPass)} className="absolute end-2 top-1/2 -translate-y-1/2 rounded-lg bg-[#eef3f0] px-3 py-1.5 text-sm font-extrabold text-[#0b3d2e]">{showPass ? c.hide : c.show}</button></div><p className="mt-1 text-sm text-[#5b6f66]">{c.passHint}</p>
            {err && <p className="mt-2 font-bold text-[#c0392b]">{err}</p>}
            <button onClick={doLogin} className="mt-5 min-h-[60px] w-full rounded-2xl bg-[#147a5a] text-lg font-extrabold text-white">{c.login}</button>
            <button onClick={async () => { if (!email.trim()) { setErr(c.errEmail); return } setErr(await clinicResetPassword(email.trim()) ? c.resetSent : c.errNet) }} className="mt-2 min-h-[48px] w-full font-extrabold text-[#147a5a]">{c.forgot}</button>
            <button onClick={() => { setMode('register'); setErr('') }} className="mt-2 min-h-[56px] w-full rounded-2xl bg-[#e3f2ea] text-lg font-extrabold text-[#0b3d2e]">{c.register}</button>
          </>
        )}
        {!user && mode === 'register' && (
          <>
            <div className="mt-4 flex gap-2">{[['clinic','🏥 '+c.clinicType],['doctor','🩺 '+c.doctorType]].map(([id,label]) => <button key={id} type="button" onClick={() => setForm({ ...form, providerType: id })} className={`min-h-[52px] flex-1 rounded-full font-extrabold ${form.providerType===id?'bg-[#0b3d2e] text-white':'bg-[#eef3f0] text-[#33463c]'}`}>{label}</button>)}</div>
            <label className={lab}>{form.providerType==='doctor' ? c.practiceName : c.clinicName} *</label>
            <input value={form.clinicName} onChange={(e) => setForm({ ...form, clinicName: e.target.value })} className={inp} />
            <label className={lab}>{c.doctorName} *</label>
            <input value={form.doctorName} onChange={(e) => setForm({ ...form, doctorName: e.target.value })} placeholder="Dr. ___" className={inp} />
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label className={lab}>{c.specialty}</label>
                <select value={form.specialty} onChange={(e) => setForm({ ...form, specialty: e.target.value })} className={inp}>{SPECIALTIES.slice(1).map((x) => <option key={x} value={x}>{t.specs[x]}</option>)}</select></div>
              <div><label className={lab}>{c.city}</label>
                <select value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className={inp}>{CITIES.map((x) => <option key={x} value={x}>{t.cityNames[x]}</option>)}</select></div>
            </div>
            <label className={lab}>{c.address} *</label>
            <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={inp} />
            <label className={lab}>{c.whatsapp} *</label>
            <input value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} inputMode="tel" placeholder="03xx-xxxxxxx" className={inp} />
            <div className="grid gap-3 sm:grid-cols-3">
              <div><label className={lab}>{c.fee}</label><input value={form.fee} onChange={(e) => setForm({ ...form, fee: e.target.value })} inputMode="numeric" className={inp} /></div>
              <div><label className={lab}>{c.days} *</label><input value={form.days} onChange={(e) => setForm({ ...form, days: e.target.value })} className={inp} /></div>
              <div><label className={lab}>{c.timing} *</label><input value={form.timing} onChange={(e) => setForm({ ...form, timing: e.target.value })} className={inp} /></div>
            </div>
            <label className={lab}>{c.email} *</label>
            <input value={email} onChange={(e) => setEmail(e.target.value)} inputMode="email" placeholder={c.emailPh} className={inp} />
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label className={lab}>{c.password} *</label><div className="relative"><input value={password} onChange={(e) => setPassword(e.target.value)} type={showPass ? 'text' : 'password'} placeholder={c.passPh} className={inp} /><button type="button" onClick={() => setShowPass(!showPass)} className="absolute end-2 top-1/2 -translate-y-1/2 rounded-lg bg-[#eef3f0] px-3 py-1.5 text-sm font-extrabold text-[#0b3d2e]">{showPass ? c.hide : c.show}</button></div><p className="mt-1 text-sm text-[#5b6f66]">{c.passHint}</p>{password && (() => { const sc = (password.length >= 8) + (/[A-Z]/.test(password) && /[a-z]/.test(password)) + /\d/.test(password) + /[^A-Za-z0-9]/.test(password); return <p className="mt-1 font-extrabold" style={{ color: sc <= 1 ? '#c0392b' : sc <= 3 ? '#b45f06' : '#0f7a5c' }}>{'●'.repeat(sc)}{'○'.repeat(4 - sc)} {sc <= 1 ? c.weak : sc <= 3 ? c.medium : c.strong} ({password.length})</p> })()}</div>
              <div><label className={lab}>{c.confirmPassword} *</label><div className="relative"><input value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} type={showPass ? 'text' : 'password'} placeholder={c.passPh} className={inp} /><button type="button" onClick={() => setShowPass(!showPass)} className="absolute end-2 top-1/2 -translate-y-1/2 rounded-lg bg-[#eef3f0] px-3 py-1.5 text-sm font-extrabold text-[#0b3d2e]">{showPass ? c.hide : c.show}</button></div></div>
            </div>
            <label className="mt-5 flex min-h-[52px] cursor-pointer items-start gap-3 rounded-2xl bg-[#f4f7f5] p-4 text-base font-bold"><input type="checkbox" checked={regConsent} onChange={(e) => setRegConsent(e.target.checked)} className="mt-1 h-6 w-6 shrink-0 accent-[#147a5a]" /><span>{lang === 'ur' ? 'میں تصدیق کرتا/کرتی ہوں کہ معلومات درست ہیں، ڈاکٹر/کلینک کی متعلقہ رجسٹریشن موجود ہے، اور میں اتفاق کرتا/کرتی ہوں:' : 'I confirm these details are true, the doctor/clinic holds the relevant registration, and I agree to:'} <a className="text-[#0f7a5c] underline" target="_blank" rel="noreferrer" href={`${import.meta.env.BASE_URL}terms.html`}>{lang === 'ur' ? 'شرائط' : 'Terms'}</a> • <a className="text-[#0f7a5c] underline" target="_blank" rel="noreferrer" href={`${import.meta.env.BASE_URL}privacy.html`}>{lang === 'ur' ? 'پرائیویسی' : 'Privacy'}</a></span></label>
            {err && <p role="alert" className="mt-2 font-bold text-[#c0392b]">{err}</p>}
            <button onClick={doRegister} className="mt-5 min-h-[60px] w-full rounded-2xl bg-[#147a5a] text-lg font-extrabold text-white">✅ {c.submitReg}</button>
            <button onClick={() => { setMode('login'); setErr('') }} className="mt-2 min-h-[52px] w-full rounded-2xl bg-[#eef3f0] font-extrabold text-[#0b3d2e]">{c.haveAccount}</button>
          </>
        )}
        {user && regDone && (
          <div className="mt-2 text-center">
            <p className="text-6xl">✅</p>
            <h3 className="mt-2 text-2xl font-extrabold">{c.regDone}</h3>
            <p className="mt-2 text-lg text-[#33463c]">{c.regDoneSub}</p>
            <button onClick={onBack} className="mt-5 min-h-[56px] w-full rounded-2xl bg-[#147a5a] text-lg font-extrabold text-white">{t.back}</button>
          </div>
        )}
        {user && !regDone && !profile && profileLoading && <div className="mx-auto mt-6 max-w-md animate-pulse rounded-[2rem] bg-white p-6 shadow-sm" aria-busy="true"><div className="h-7 w-2/3 rounded-full bg-[#e6efe9]" /><div className="mt-4 h-5 w-full rounded-full bg-[#eef3f0]" /><div className="mt-3 h-5 w-1/2 rounded-full bg-[#eef3f0]" /><div className="mt-6 h-14 rounded-full bg-[#e6efe9]" /></div>}
        {user && !regDone && !profile && !profileLoading && (
          <>
            <p className="mt-2 text-lg">✅ {user.email}</p>
            <p className="mt-2 rounded-2xl bg-[#fbeedd] p-4 font-bold text-[#8a4b04]">⏳ {c.pending} — {c.pendingSub}</p>
            <p className="mt-2 break-all text-sm text-[#5b6f66]">{c.accountId}: {user.uid}</p>
            <ManagerJoin user={user} doctors={doctors} />
            <button onClick={() => clinicSignOut()} className="mt-4 min-h-[52px] w-full rounded-2xl bg-[#fbe7e4] font-extrabold text-[#c0392b]">{c.logout}</button>
          </>
        )}
        {user && profile && (
          <>
            <p className="mt-1 text-lg">{c.greeting}, <b>{profile.clinicName || user.email}</b></p>
            {myDoctor && (
              <div className="mt-5 rounded-[2rem] bg-[#0b3d2e] p-6 text-white shadow-lg">
                <p className="font-extrabold">{myDoctor.name} — {myDoctor.hospital}</p>
                <p className="mb-3 mt-1 text-emerald-100/80">{t.setStatus}</p>
                <div className="grid grid-cols-2 gap-2">
                  {['available', 'rush', 'leave', 'closed'].map((st) => (
                    <button key={st} onClick={() => onStatus(myDoctor.id, st)} className={`min-h-[56px] rounded-2xl font-extrabold ${myDoctor.todayStatus === st ? 'bg-[#f4c542] text-[#10231b]' : 'bg-white/15'}`}>{t.status[st]}</button>
                  ))}
                </div>
              </div>
            )}
            <div className="mt-5 rounded-[2rem] bg-[#f4f7f5] p-6 ring-1 ring-[#e6efe9]">
              <p className="font-extrabold">🎟️ {c.tokenSettings}</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <div><label className={lab}>{c.tokenPrefix}</label><input value={tokPrefix} onChange={(e) => saveTok(e.target.value.toUpperCase().slice(0,3), tokNext)} className={inp} /></div>
                <div><label className={lab}>{c.nextToken}</label><input value={tokNext} onChange={(e) => saveTok(tokPrefix, Math.max(1, Number(e.target.value) || 1))} inputMode="numeric" className={inp} /></div>
              </div>
              <label className={lab}>{c.walkIn} — {c.walkInName}</label>
              <div className="flex gap-2"><input value={walkName} onChange={(e) => setWalkName(e.target.value)} className={inp} />
                  <button onClick={async () => { const tok = await takeToken(); const saved = await submitAppointment({ doctorId: profile.doctorId, doctor: myDoctor?.name || profile.clinicName, hospital: myDoctor?.hospital || '', token: tok, name: walkName.trim() || 'Walk-in', phone: '03000000000', date: todayKey(), dateLabel: new Date().toDateString(), slot: 'Walk-in', reason: '', status: 'pending' }); setIssued(saved ? tok : tok + ' ⚠️ ' + t.notSaved); setAppts((prev) => [{ id: 'walk-' + tok, token: tok, name: walkName.trim() || 'Walk-in', phone: '', dateLabel: new Date().toDateString(), slot: 'Walk-in', status: 'pending' }, ...prev]); setWalkName('') }} className="min-h-[52px] shrink-0 rounded-xl bg-[#f4c542] px-4 font-extrabold text-[#10231b]">🎟️ {c.issueToken}</button></div>
              {issued && <p className="mt-2 text-xl font-extrabold text-[#0f7a5c]">✅ {c.issued}: {issued}</p>}
            </div>
            <div className="mt-6 flex items-center justify-between"><h3 className="text-xl font-extrabold">📅 {c.appointments} ({appts.length})</h3><button onClick={() => setOnlyToday(!onlyToday)} className="rounded-full bg-[#e3f2ea] px-4 py-2 font-extrabold text-[#0b3d2e]">{onlyToday ? c.todayAppts : c.allAppts}</button></div>
            {appts.length === 0 ? <p className="mt-2 text-[#5b6f66]">{c.noAppts}</p> : appts.filter((a,i,arr)=>arr.findIndex(x=>x.token===a.token&&x.name===a.name)===i).filter((a)=>!onlyToday || a.date===todayKey() || a.slot==='Walk-in').sort((a,b)=>String(a.date||'').localeCompare(String(b.date||'')) || slotMinutes(a.slot)-slotMinutes(b.slot) || String(a.token).localeCompare(String(b.token), undefined, {numeric:true})).map((a) => (
              <article key={a.id} className="mt-4 rounded-[1.75rem] bg-[#f4f7f5] p-5 ring-1 ring-[#e6efe9]">
                <p><b>{a.token}</b> • {a.dateLabel} • {a.slot} • <span className={`font-extrabold ${String(a.status).startsWith('cancelled') ? 'text-[#c0392b]' : ''}`}>{a.status === 'cancelled-by-patient' ? '❌ ' + t.cancelledByPatient : a.status}</span></p>
                <p>👤 {a.name} • 📱 {a.phone}{a.reason ? ` • ${a.reason}` : ''}</p>
                <div className="mt-2 flex gap-2">
                  <button onClick={async () => { if (await setAppointmentStatus(a.id, 'confirmed')) setAppts(appts.map((x) => x.id === a.id ? { ...x, status: 'confirmed' } : x)) }} className="min-h-[48px] flex-1 rounded-xl bg-[#147a5a] font-extrabold text-white">✅ {c.confirm}</button>
                  <button onClick={async () => { if (await setAppointmentStatus(a.id, 'cancelled')) setAppts(appts.map((x) => x.id === a.id ? { ...x, status: 'cancelled' } : x)) }} className="min-h-[48px] flex-1 rounded-xl bg-[#fbe7e4] font-extrabold text-[#c0392b]">{c.cancel}</button>
                  <button onClick={async () => { if (await setAppointmentStatus(a.id, 'done')) setAppts(appts.map((x) => x.id === a.id ? { ...x, status: 'done' } : x)) }} className="min-h-[48px] flex-1 rounded-xl bg-[#e3f2ea] font-extrabold text-[#0b3d2e]">✔ Done</button>
                  <button onClick={async () => { if (await setAppointmentStatus(a.id, 'no-show')) setAppts(appts.map((x) => x.id === a.id ? { ...x, status: 'no-show' } : x)) }} className="min-h-[48px] flex-1 rounded-xl bg-[#fbeedd] font-extrabold text-[#8a4b04]">No-show</button>
                  <button onClick={async () => { const tok = await takeToken(); if (await setAppointmentToken(a.id, tok)) setAppts((prev) => prev.map((x) => x.id === a.id ? { ...x, token: tok } : x)); else setErr(t.notSaved) }} className="min-h-[48px] flex-1 rounded-xl bg-[#f4c542] font-extrabold text-[#10231b]">🎟️ {c.assignToken}</button>
                  <a href={`https://wa.me/${String(a.phone).replace(/\D/g, '').replace(/^0/, '92')}`} target="_blank" rel="noreferrer" className="flex min-h-[48px] flex-1 items-center justify-center rounded-xl bg-[#e3f2ea] font-extrabold text-[#0b3d2e]">WhatsApp</a>
                </div>
              </article>
            ))}
            <TeamRequests doctorId={profile.doctorId} clinicName={profile.clinicName} />
          {profile.role === 'admin' && <AdminSection doctors={doctors} />}
            <button onClick={() => clinicSignOut()} className="mt-5 min-h-[52px] w-full rounded-2xl bg-[#fbe7e4] font-extrabold text-[#c0392b]">{c.logout}</button>
          </>
        )}
      </div>
    </div>
  )
}

function ManagerJoin({ user, doctors }) {
  const [doctorId, setDoctorId] = useState('')
  const [msg, setMsg] = useState('')
  return (
    <div className="mt-5 rounded-2xl bg-[#f4f7f5] p-4">
      <p className="font-extrabold">👥 Manager / Receptionist ho?</p>
      <p className="text-sm text-[#5b6f66]">Doctor/clinic select karo — wo approve karein ge to dashboard khul jayega.</p>
      <select value={doctorId} onChange={(e) => setDoctorId(e.target.value)} className="mt-2 min-h-[52px] w-full rounded-xl border px-3">
        <option value="">Doctor / Clinic select…</option>
        {doctors.map((d) => <option key={d.id} value={d.id}>{d.name} — {d.hospital}</option>)}
      </select>
      <button disabled={!doctorId} onClick={async () => { const d = doctors.find(x => x.id === doctorId); setMsg(await requestTeamJoin(user.uid, user.email, doctorId, d?.name || '') ? '✅ Request bhej di — doctor approve karein ge' : '❌ Error, dobara try karo') }} className="mt-2 min-h-[52px] w-full rounded-xl bg-[#147a5a] font-extrabold text-white disabled:opacity-50">Join Request Bhejo</button>
      {msg && <p className="mt-2 font-bold">{msg}</p>}
    </div>
  )
}
function TeamRequests({ doctorId, clinicName }) {
  const [reqs, setReqs] = useState([])
  useEffect(() => { if (doctorId) fetchTeamRequests(doctorId).then(setReqs) }, [doctorId])
  const pending = reqs.filter((r) => r.status === 'pending')
  if (!pending.length) return null
  return (
    <div className="mt-6 rounded-3xl bg-[#fff8e1] p-4">
      <h3 className="text-xl font-extrabold">👥 Manager Requests ({pending.length})</h3>
      {pending.map((r) => (
        <p key={r.id} className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white p-3"><span><b>{r.email}</b><br/><span className="text-sm text-[#5b6f66]">Manager banna chahta hai</span></span>
        <span className="flex gap-2"><button onClick={async () => { if (await approveTeamRequest(r, clinicName)) setReqs(reqs.map(x => x.id === r.id ? { ...x, status: 'approved' } : x)) }} className="rounded-xl bg-[#147a5a] px-4 py-2 font-extrabold text-white">✅ Approve</button>
        <button onClick={async () => { if (await rejectTeamRequest(r.id)) setReqs(reqs.map(x => x.id === r.id ? { ...x, status: 'rejected' } : x)) }} className="rounded-xl bg-[#fbe7e4] px-4 py-2 font-extrabold text-[#c0392b]">Reject</button></span></p>
      ))}
    </div>
  )
}
function AdminSection({ doctors }) {
  const [regs, setRegs] = useState([])
  const [msg, setMsg] = useState('')
  const [tab, setTab] = useState('pending')
  const [q, setQ] = useState('')
  useEffect(() => { fetchRegistrations().then(setRegs) }, [])
  const pending = regs.filter((r) => r.status === 'pending')
  const shownDoctors = doctors.filter((d) => !q || `${d.name} ${d.hospital} ${d.specialty}`.toLowerCase().includes(q.toLowerCase()))
  return (
    <div className="mt-6 rounded-3xl bg-[#0b3d2e] p-4 text-white sm:p-5">
      <h3 className="text-2xl font-extrabold">👑 Sahulat Admin</h3>
      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-2xl bg-white/10 p-3"><p className="text-2xl font-extrabold">{doctors.length}</p><p className="text-xs">Doctors</p></div>
        <div className="rounded-2xl bg-[#f4c542] p-3 text-[#10231b]"><p className="text-2xl font-extrabold">{pending.length}</p><p className="text-xs font-bold">Pending</p></div>
        <div className="rounded-2xl bg-white/10 p-3"><p className="text-2xl font-extrabold">{doctors.filter(d=>d.todayStatus==='available'&&d.updatedDay===todayKey()).length}</p><p className="text-xs">Available today</p></div>
      </div>
      <div className="mt-3 flex gap-2">
        {[['pending','⏳ Pending Clinics'],['doctors','🩺 Doctors']].map(([id,label]) => <button key={id} onClick={() => setTab(id)} className={`min-h-[48px] flex-1 rounded-full font-extrabold ${tab===id?'bg-white text-[#0b3d2e]':'bg-white/15'}`}>{label}</button>)}
      </div>
      {msg && <p className="mt-2 font-extrabold text-[#f4c542]">{msg}</p>}
      {tab === 'pending' && (pending.length === 0 ? <p className="mt-3 rounded-2xl bg-white/10 p-4">✅ No pending clinics. New registrations will appear here.</p> : pending.map((r) => (
        <article key={r.id} className="mt-3 rounded-2xl bg-white p-4 text-[#10231b]">
          <p><b>{r.clinicName}</b> — {r.doctorName} ({r.specialty})</p>
          <p className="text-sm text-[#5b6f66]">📍 {r.address}, {r.city}<br/>🕐 {r.days} • {r.timing} • Fee Rs {r.fee}<br/>📱 {r.whatsapp} • ✉️ {r.email}</p>
          <p className="mt-2 rounded-xl bg-[#f4f7f5] p-2 text-sm">✔ Verify: clinic exists • doctor name • WhatsApp number • timing/fee</p>
          <div className="mt-2 flex gap-2">
            <a href={`https://wa.me/${String(r.whatsapp).replace(/\D/g,'').replace(/^0/,'92')}`} target="_blank" rel="noreferrer" className="flex min-h-[48px] flex-1 items-center justify-center rounded-xl bg-[#e3f2ea] font-extrabold text-[#0b3d2e]">WhatsApp</a>
            <button onClick={async () => { if (await approveRegistration(r)) { setRegs(regs.map(x => x.id === r.id ? { ...x, status: 'approved' } : x)); setMsg('✅ Approved: ' + r.clinicName) } }} className="min-h-[48px] flex-1 rounded-xl bg-[#147a5a] font-extrabold text-white">✅ Approve</button>
            <button onClick={async () => { if (await rejectRegistration(r.id)) setRegs(regs.map(x => x.id === r.id ? { ...x, status: 'rejected' } : x)) }} className="min-h-[48px] flex-1 rounded-xl bg-[#fbe7e4] font-extrabold text-[#c0392b]">Reject</button>
          </div>
        </article>
      )))}
      {tab === 'doctors' && (<>
        <input value={q} onChange={(e)=>setQ(e.target.value)} placeholder="Search doctor / clinic…" className="mt-3 min-h-[52px] w-full rounded-2xl px-4 text-lg text-[#10231b] outline-none" />
        {shownDoctors.map((d) => (
          <p key={d.id} className="mt-2 flex items-center justify-between gap-2 rounded-2xl bg-white px-3 py-2.5 text-[#10231b]"><span><b>{d.name}</b><br/><span className="text-sm text-[#5b6f66]">{d.specialty} • {d.hospital} • {d.updatedDay===todayKey()?'🟢 updated today':'⚪ not updated today'}</span></span><button onClick={async () => { if (confirm('Delete ' + d.name + '?') && await deleteDoctor(d.id)) setMsg('🗑️ Deleted — refresh karein') }} className="shrink-0 rounded-lg bg-[#fbe7e4] px-3 py-1.5 font-extrabold text-[#c0392b]">Delete</button></p>
        ))}
      </>)}
    </div>
  )
}
