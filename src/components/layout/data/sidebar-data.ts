import {
  IconHelp,
  IconLayoutDashboard,
  IconUsers,
  IconBrandWechat,
  IconBuildings,
} from '@tabler/icons-react'
import { Bot } from 'lucide-react'
import { type SidebarData } from '../types'

export const sidebarData: SidebarData = {
  navGroups: [
    {
      role: 'superuser',
      title: 'General',
      items: [
        {
          title: 'Dashboard',
          url: '/',
          icon: IconLayoutDashboard,
        },
        {
          title: 'Prompt Bot',
          url: '/prompt-bot',
          icon: Bot,
        },
        {
          title: 'Replies Recommendation',
          url: '/reply-recommendation',
          icon: IconHelp,
        },
        {
          title: 'AMA',
          url: '/ama',
          icon: IconBrandWechat,
        },
        {
          title: 'Users',
          url: '/users',
          icon: IconUsers,
        },
        {
          title: 'Tenants',
          url: '/tenants',
          icon: IconBuildings,
        },
        {
          title: 'Subscription Plans',
          url: '/subscription-plans',
          icon: IconBuildings,
        },
      ],
    },
    {
      role: 'admin',
      title: 'General',
      items: [
        {
          title: 'Dashboard',
          url: '/',
          icon: IconLayoutDashboard,
        },
        {
          title: 'Prompt Bot',
          url: '/prompt-bot',
          icon: Bot,
        },
        {
          title: 'Replies Recommendation',
          url: '/reply-recommendation',
          icon: IconHelp,
        },
        {
          title: 'AMA',
          url: '/ama',
          icon: IconBrandWechat,
        },
        {
          title: 'Users',
          url: '/users',
          icon: IconUsers,
        },
      ],
    },
    {
      role: 'user_admin',
      title: 'General',
      items: [
        {
          title: 'Dashboard',
          url: '/',
          icon: IconLayoutDashboard,
        },
        {
          title: 'Prompt Bot',
          url: '/prompt-bot',
          icon: Bot,
        },
        {
          title: 'Replies Recommendation',
          url: '/reply-recommendation',
          icon: IconHelp,
        },
        {
          title: 'AMA',
          url: '/ama',
          icon: IconBrandWechat,
        },
        {
          title: 'Users',
          url: '/users',
          icon: IconUsers,
        },
      ],
    },
    {
      role: 'user',
      title: 'General',
      items: [
        {
          title: 'Dashboard',
          url: '/',
          icon: IconLayoutDashboard,
        },
        {
          title: 'Prompt Bot',
          url: '/prompt-bot',
          icon: Bot,
        },
        {
          title: 'Replies Recommendation',
          url: '/reply-recommendation',
          icon: IconHelp,
        },
        {
          title: 'AMA',
          url: '/ama',
          icon: IconBrandWechat,
        },
      ],
    },
  ],
}
