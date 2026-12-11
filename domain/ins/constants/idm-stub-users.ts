export const IDM_STUB_USERS = {
  lukeSkywalker: {
    email: 'luke.skywalker@example.com',
    displayName: 'Luke Skywalker',
    firstOrganisation: {
      id: '0000000b-0000-4000-8000-000000000001',
      name: 'Rebels',
      approvedRoles: ['Notifier'],
    },
    organisationWithOnlyAPendingRole: {
      name: 'Empire',
      relationshipId: '0000000c-0000-4000-8000-000000000013',
    },
  },
} as const;
