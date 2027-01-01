import { BookOpen, CalendarDays, ChartNoAxesCombined, Fingerprint, Wallet } from 'lucide-react'

const school = '/landing/products/asanschool/'

// Premium dark captures share the light exports' widths and framing.
function screen(name, widths, width = 390, height = 844) {
  return { src: school + name, darkSrc: school + 'dark/' + name, widths, width, height }
}

const schoolShowcase = {
  slug: 'school-management-system',
  name: 'AsanSchool',
  headline: 'Complete school management, simplified.',
  description: 'One integrated platform for managing every aspect of your school.',
  capabilities: [
    [BookOpen, 'Academics'],
    [Wallet, 'Finance'],
    [Fingerprint, 'Biometric attendance'],
    [CalendarDays, 'Timetabling'],
    [ChartNoAxesCombined, 'Analytics']
  ],
  layers: [
    {
      placement: 'dashboard', ...screen('dashboard', [960, 1600, 2560], 3204, 2160),
      mobile: screen('dashboard-mobile', [390, 780]),
      alt: 'AsanSchool dashboard with school totals and daily financial activity'
    },
    {
      placement: 'invoice', src: school + 'invoice', widths: [400, 800],
      width: 2380, height: 3368,
      alt: 'Sample AsanSchool sales invoice for school supplies'
    },
    {
      placement: 'schedule', ...screen('timetable', [640, 1120, 1680], 2584, 1132),
      mobile: screen('timetable-mobile', [390, 780]),
      alt: 'Class timetable with color-coded periods'
    },
    {
      placement: 'phone', ...screen('attendance', [390, 780]), mobile: false,
      alt: 'Teacher’s mobile attendance register'
    }
  ]
}

export const products = [
  schoolShowcase,
  {
    slug: 'pakhlai',
    name: 'Pakhlai',
    description: 'Restaurant Management System',
    url: 'https://pakhlai.com/',
  },
]
