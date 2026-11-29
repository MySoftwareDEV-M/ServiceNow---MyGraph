import { Role } from '@servicenow/sdk/core'

/** Required to call MyGraphAPI. Admins (and system jobs) pass the check as well. */
export const integrationRole = Role({
    name: 'x_894404_mygraph.integration',
    description:
        'Allows extension apps and integrations to create, update and remove MyGraph records through MyGraphAPI.',
})
