import {
  IconLayoutDashboard,
  IconUsers,
  IconBrandWechat,
  IconBuildings,
  IconBuildingStore,
  IconRobotFace,
  IconWorld,
  IconFileText,
  IconForms,
  IconTemplate,
} from '@tabler/icons-react'
import { type SidebarData } from '../types'

export const sidebarData: SidebarData = {
  navGroups: [
    {
      role: 'superuser',
      title: 'General',
      items: [
        // {
        //   title: 'Dashboard',
        //   url: '/',
        //   icon: IconLayoutDashboard,
        // },
        // {
        //   title: 'Prompt Bot',
        //   url: '/prompt-bot',
        //   icon: Bot,
        // },
        // {
        //   title: 'Replies Recommendation',
        //   url: '/reply-recommendation',
        //   icon: IconHelp,
        // },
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
          title: 'Clients',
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
      role: 'superuser',
      title: 'Other',
      items: [
        {
          title: 'Global Settings',
          icon: IconWorld,
          items: [
            {
              title: 'Documents',
              url: '/settings/documents',
              icon: IconFileText,
            },
            // {
            //   title: 'Classifier Fields',
            //   url: '/settings/custom-fields',
            //   icon: IconForms,
            // },
          ],
        },
        {
          title: 'Client Settings',
          icon: IconBuildingStore,
          items: [
            // {
            //   title: 'LLM Models',
            //   url: '/tenant-settings/llm-models',
            //   icon: IconRobotFace,
            // },
            {
              title: 'Classifier Templates',
              url: '/settings/classifier-templates',
              icon: IconTemplate,
            },
            // {
            //   title: 'Classification Schemas',
            //   url: '/tenant-settings/classification-schemas',
            //   icon: IconRobotFace,
            // },
          ],
        },
      ],
    },
    {
      role: 'admin',
      title: 'General',
      items: [
        // {
        //   title: 'Dashboard',
        //   url: '/',
        //   icon: IconLayoutDashboard,
        // },
        // {
        //   title: 'Prompt Bot',
        //   url: '/prompt-bot',
        //   icon: Bot,
        // },
        // {
        //   title: 'Replies Recommendation',
        //   url: '/reply-recommendation',
        //   icon: IconHelp,
        // },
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
      role: 'admin',
      title: 'Other',
      items: [
        {
          title: 'Settings',
          icon: IconWorld,
          items: [
            {
              title: 'Documents',
              url: '/settings/documents',
              icon: IconFileText,
            },
            // {
            //   title: 'Classifier Fields',
            //   url: '/settings/custom-fields',
            //   icon: IconForms,
            // },
          ],
        },
        {
          title: 'Client Settings',
          icon: IconBuildingStore,
          items: [
            // {
            //   title: 'LLM Models',
            //   url: '/tenant-settings/llm-models',
            //   icon: IconRobotFace,
            // },
            {
              title: 'Classifier Templates',
              url: '/settings/classifier-templates',
              icon: IconTemplate,
            },
            // {
            //   title: 'Classification Schemas',
            //   url: '/tenant-settings/classification-schemas',
            //   icon: IconRobotFace,
            // },
          ],
        },
      ],
    },
    {
      role: 'user_admin',
      title: 'General',
      items: [
        // {
        //   title: 'Dashboard',
        //   url: '/',
        //   icon: IconLayoutDashboard,
        // },
        // {
        //   title: 'Prompt Bot',
        //   url: '/prompt-bot',
        //   icon: Bot,
        // },
        // {
        //   title: 'Replies Recommendation',
        //   url: '/reply-recommendation',
        //   icon: IconHelp,
        // },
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
      title: 'Other',
      items: [
        {
          title: 'Client Settings',
          icon: IconBuildingStore,
          items: [
            // {
            //   title: 'LLM Models',
            //   url: '/tenant-settings/llm-models',
            //   icon: IconRobotFace,
            // },
            {
              title: 'Classifier Templates',
              url: '/settings/classifier-templates',
              icon: IconTemplate,
            },
            // {
            //   title: 'Classification Schemas',
            //   url: '/tenant-settings/classification-schemas',
            //   icon: IconRobotFace,
            // },
          ],
        },
      ],
    },
    {
      role: 'user',
      title: 'General',
      items: [
        // {
        //   title: 'Dashboard',
        //   url: '/',
        //   icon: IconLayoutDashboard,
        // },
        // {
        //   title: 'Prompt Bot',
        //   url: '/prompt-bot',
        //   icon: Bot,
        // },
        // {
        //   title: 'Replies Recommendation',
        //   url: '/reply-recommendation',
        //   icon: IconHelp,
        // },
        {
          title: 'AMA',
          url: '/ama',
          icon: IconBrandWechat,
        },
      ],
    },
  ],
}
