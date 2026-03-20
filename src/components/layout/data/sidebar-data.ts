import {
  IconUsers,
  IconBrandWechat,
  IconBuildings,
  IconCategoryPlus,
  IconCreditCard,
  IconDatabase,
} from '@tabler/icons-react'
import { type SidebarData } from '../types'

export const sidebarData: SidebarData = {
  navGroups: [
    {
      role: 'superuser',
      title: 'General',
      items: [
        {
          title: 'Agent',
          url: '/agent',
          icon: IconBrandWechat,
        },
      ],
    },
    {
      role: 'superuser',
      title: 'Admin',
      items: [
        {
          title: 'Users',
          url: '/users',
          icon: IconUsers,
        },
        {
          title: 'Clients',
          url: '/tenants',
          icon: IconBuildings,
        },
        {
          title: 'Subscription Plans',
          url: '/subscription-plans',
          icon: IconCreditCard,
        },
      ],
    },
    {
      role: 'superuser',
      title: 'Classifications',
      items: [
        {
          title: 'Datasets',
          url: '/settings/datasets',
          icon: IconDatabase,
        },
        {
          title: 'Classifiers',
          url: '/settings/classifiers',
          icon: IconCategoryPlus,
        },
      ],
    },
    {
      role: 'user_admin',
      title: 'General',
      items: [
        {
          title: 'Agent',
          url: '/agent',
          icon: IconBrandWechat,
        },
      ],
    },
    {
      role: 'user_admin',
      title: 'Admin',
      items: [
        {
          title: 'Users',
          url: '/users',
          icon: IconUsers,
        },
        {
          title: 'Subscription History',
          url: '/subscription-history',
          icon: IconCreditCard,
        },
      ],
    },
    {
      role: 'user_admin',
      title: 'Classifications',
      items: [
        {
          title: 'Datasets',
          url: '/settings/datasets',
          icon: IconDatabase,
        },
        {
          title: 'Classifiers',
          url: '/settings/classifiers',
          icon: IconCategoryPlus,
        },
      ],
    },
    {
      role: 'user',
      title: 'General',
      items: [
        {
          title: 'Agent',
          url: '/agent',
          icon: IconBrandWechat,
        },
      ],
    },
  ],
}
