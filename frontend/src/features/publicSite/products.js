import { BookOpen, CalendarDays, ChartNoAxesCombined, Fingerprint, Wallet } from 'lucide-react'

const school = '/landing/products/asanschool/'

// Premium dark captures share the light exports' widths and framing.
function screen(name, widths, width = 390, height = 844) {
  return { src: school + name, darkSrc: school + 'dark/' + name, widths, width, height }
}

export const schoolShowcase = {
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

// The existing catalog uses the generic slug for the school platform.
const schoolSlugs = new Set(['school-management-system', 'asan-school', 'asanschool'])

function priority(product) {
  return (product.is_featured ? 2 : 0) + (product.school ? 1 : 0)
}

export function publishedProducts(records) {
  return records
    .filter(item => item?.name && item.slug)
    .map(item => {
      const url = item.product_url || item.cta_url || ''
      return {
        ...item,
        name: item.slug === 'school-management-system' && item.name === 'School Management System'
          ? schoolShowcase.name : item.name,
        url: /^(https?:\/\/|\/(?!\/))/i.test(url) ? url : '',
        school: schoolSlugs.has(item.slug),
      }
    })
    .sort((a, b) => priority(b) - priority(a))
}
