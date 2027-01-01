import { NavLink, Outlet } from 'react-router'

import PageHeader from '../../components/ui/PageHeader'
import { useAuth } from '../../context/AuthContext'

const tabs = [
  ['general', 'General'],
  ['inquiries', 'Inquiries', 'website.contact.manage'],
  ['company', 'Company'],
  ['branding', 'Branding'],
  ['navigation', 'Navigation'],
  ['landing', 'Landing page'],
  ['products', 'Products'],
  ['integrations', 'Integrations'],
  ['contact', 'Contact'],
  ['seo', 'SEO'],
  ['media', 'Media'],
]

export default function WebsiteLayout() {
  const { hasPermission } = useAuth()
  const visibleTabs = tabs.filter(([, , permission]) => !permission || hasPermission(permission))

  return (
    <div className="page website-page">
      <PageHeader eyebrow="Public website CMS" title="Website" description="Manage website content, settings, and visitor inquiries." />
      <nav className="website-tabs" aria-label="Website management">
        {visibleTabs.map(([path, label]) => <NavLink key={path} to={path} className={({ isActive }) => isActive ? 'website-tabs__link website-tabs__link--active' : 'website-tabs__link'}>{label}</NavLink>)}
      </nav>
      <Outlet />
    </div>
  )
}
