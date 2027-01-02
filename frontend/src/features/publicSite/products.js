import {
  BookOpen, CalendarCheck, CalendarDays, ChartNoAxesCombined, ChefHat, ClipboardList,
  Fingerprint, GraduationCap, LayersPlus, LayoutDashboard, QrCode, Wallet
} from 'lucide-react'

const school = '/landing/products/asanschool/'
const pakhlai = '/landing/products/pakhlai/'

// Premium dark captures share the light exports' widths and framing.
function screen(name, widths, width = 390, height = 844) {
  return { src: school + name, darkSrc: school + 'dark/' + name, widths, width, height }
}

const schoolShowcase = {
  slug: 'school-management-system',
  name: 'AsanSchool',
  icon: GraduationCap,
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

const pakhlaiShowcase = {
  slug: 'pakhlai',
  name: 'Pakhlai',
  icon: ChefHat,
  reverse: true,
  url: 'https://pakhlai.com/',
  headline: 'Restaurant management in real time.',
  description: 'See which tables are free, follow orders through the kitchen, and track sales from your phone.',
  capabilities: [
    [LayoutDashboard, 'Live floor'],
    [QrCode, 'QR menus'],
    [ClipboardList, 'Order tracking'],
    [CalendarCheck, 'Reservations'],
    [ChartNoAxesCombined, 'Sales reports'],
    [LayersPlus, 'More operations']
  ],
  layers: [
    {
      placement: 'live-floor', src: pakhlai + 'live-floor', widths: [640, 1120, 1902],
      width: 1902, height: 1067,
      alt: 'Pakhlai live floor showing occupied tables, available seats and order status'
    },
    {
      placement: 'mobile-dashboard', src: pakhlai + 'dashboard', widths: [256],
      width: 256, height: 567,
      alt: 'Mobile dashboard with restaurant sales and revenue trends'
    },
    {
      placement: 'qr-menu', src: pakhlai + 'qr-menu', widths: [253],
      width: 253, height: 565,
      alt: 'Customer QR menu with photos, prices and ordering options'
    },
    {
      placement: 'menu-management', src: pakhlai + 'menu-management', widths: [480, 960, 1915],
      width: 1915, height: 875,
      alt: 'Pakhlai menu management showing categories, dishes, prices and availability'
    }
  ]
}

export const products = [schoolShowcase, pakhlaiShowcase]
