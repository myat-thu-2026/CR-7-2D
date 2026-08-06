import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export type Language = 'mm' | 'en'

const en = {
  home: 'Home',
  calendar: 'Calendar',
  installApp: 'Install app',
  installHelp: 'Open your browser menu and choose “Install app” or “Add to Home Screen”.',
  latestWinner: 'Latest winner',
  waitingFirst: 'Waiting for the first scheduled result',
  releasedAt: 'Released at',
  todayWinners: 'Today’s winning numbers',
  winners: 'Winning numbers',
  hourly2D: '6 daily results · Every 2 hours · 10:30 AM–8:30 PM',
  myanmarTime: 'Myanmar time',
  winner: 'Winner',
  upcoming: 'Upcoming',
  pending: 'Pending',
  released: 'Released',
  scheduledFor: 'Scheduled for',
  notPublished: 'Not published',
  threeDLatest: '3D Latest',
  contactUs: 'Contact us',
  phone: 'Phone',
  email: 'Email',
  telegram: 'Telegram',
  facebook: 'Facebook',
  viber: 'Viber',
  openPage: 'Open page',
  twoDTitle: '2D Winning Numbers',
  twoDSubtitle: 'Admin-scheduled hourly results',
  historyTitle: '2D History',
  historySubtitle: 'Hourly winning-number history',
  historyStats: 'History stats',
  days: 'Days',
  latest: 'Latest',
  threeDResults: '3D Results',
  threeDSubtitle: 'Draws on the 1st and 16th',
  drawHistory: 'Draw history',
  upcomingHolidays: 'Upcoming holidays',
  noHolidayDraws: 'No draws on public holidays',
  drawDay: 'Draw day',
  language: 'Language',
  update: 'Update',
  am: 'AM',
  pm: 'PM',
  loading: 'Loading…',
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
} as const

type TranslationKey = keyof typeof en

const mm: Record<TranslationKey, string> = {
  home: 'ပင်မ',
  calendar: 'ပြက္ခဒိန်',
  installApp: 'App သွင်းရန်',
  installHelp: 'ဘရောက်ဇာ မီနူးကိုဖွင့်ပြီး “Install app” သို့မဟုတ် “Add to Home Screen” ကို ရွေးပါ။',
  latestWinner: 'နောက်ဆုံးထွက် ဂဏန်း',
  waitingFirst: 'ပထမဆုံး သတ်မှတ်ထားသော ဂဏန်းကို စောင့်နေသည်',
  releasedAt: 'ထွက်ချိန်',
  todayWinners: 'ယနေ့ ထွက်ဂဏန်းများ',
  winners: 'ထွက်ဂဏန်းများ',
  hourly2D: 'တစ်နေ့ ၆ ကြိမ် · ၂ နာရီခြား · မနက် ၁၀:၃၀ မှ ည ၈:၃၀',
  myanmarTime: 'မြန်မာစံတော်ချိန်',
  winner: 'ထွက်ပြီး',
  upcoming: 'မထွက်သေး',
  pending: 'စောင့်ဆိုင်း',
  released: 'ထွက်ချိန်',
  scheduledFor: 'ထွက်မည့်အချိန်',
  notPublished: 'မထုတ်ပြန်ရသေး',
  threeDLatest: 'နောက်ဆုံး ၃D',
  contactUs: 'ဆက်သွယ်ရန်',
  phone: 'ဖုန်း',
  email: 'အီးမေးလ်',
  telegram: 'တယ်လီဂရမ်',
  facebook: 'ဖေ့စ်ဘုတ်',
  viber: 'ဗိုက်ဘာ',
  openPage: 'စာမျက်နှာဖွင့်ရန်',
  twoDTitle: '2D ထွက်ဂဏန်းများ',
  twoDSubtitle: 'နာရီအလိုက် သတ်မှတ်ထားသော ရလဒ်များ',
  historyTitle: '2D မှတ်တမ်း',
  historySubtitle: 'နာရီအလိုက် ထွက်ဂဏန်းမှတ်တမ်း',
  historyStats: 'မှတ်တမ်း အချက်အလက်',
  days: 'ရက်',
  latest: 'နောက်ဆုံး',
  threeDResults: '၃D ရလဒ်များ',
  threeDSubtitle: 'လစဉ် ၁ ရက်နှင့် ၁၆ ရက်',
  drawHistory: 'ထွက်ဂဏန်းမှတ်တမ်း',
  upcomingHolidays: 'လာမည့် ရုံးပိတ်ရက်များ',
  noHolidayDraws: 'ရုံးပိတ်ရက်များတွင် ဂဏန်းမထွက်ပါ',
  drawDay: 'ထွက်ရက်',
  language: 'ဘာသာစကား',
  update: 'အပ်ဒိတ်',
  am: 'နံနက်',
  pm: 'ညနေ',
  loading: 'ခဏစောင့်ပါ…',
  previousMonth: 'ယခင်လ',
  nextMonth: 'နောက်လ',
}

interface LanguageContextValue {
  language: Language
  setLanguage: (language: Language) => void
  t: (key: TranslationKey) => string
}

const LanguageContext = createContext<LanguageContextValue | null>(null)

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    const saved = localStorage.getItem('app_language')
    return saved === 'en' ? 'en' : 'mm'
  })

  function setLanguage(next: Language) {
    setLanguageState(next)
    localStorage.setItem('app_language', next)
  }

  useEffect(() => {
    document.documentElement.lang = language === 'mm' ? 'my' : 'en'
  }, [language])

  const value = useMemo<LanguageContextValue>(() => ({
    language,
    setLanguage,
    t: (key) => (language === 'mm' ? mm[key] : en[key]),
  }), [language])

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext)
  if (!context) throw new Error('useLanguage must be used inside LanguageProvider')
  return context
}
