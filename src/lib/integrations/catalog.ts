/**
 * Native channel integrations. The `InboundChannel` contract (see ./types.ts) is what each adapter
 * implements; none are connected until credentials are configured and provider review completes.
 * See docs/integrations.md for the step-by-step setup for each provider.
 */
export const INTEGRATIONS = [
  {
    id: 'gmail',
    name: 'Gmail',
    description: 'Sync a Google Workspace support inbox and send replies from it.',
    requirements: [
      'Google Cloud OAuth client',
      'gmail.modify scope (restricted)',
      'Google security assessment for production',
      'Pub/Sub push for new-mail notifications',
    ],
  },
  {
    id: 'outlook',
    name: 'Outlook / Microsoft 365',
    description: 'Sync a shared mailbox via Microsoft Graph.',
    requirements: [
      'Azure app registration',
      'Mail.ReadWrite + Mail.Send permissions',
      'Admin consent per tenant',
      'Graph change-notification subscription',
    ],
  },
  {
    id: 'slack',
    name: 'Slack',
    description: 'Post new and urgent conversations to a channel; reply from threads.',
    requirements: [
      'Slack app with chat:write',
      'OAuth install per workspace',
      'Events API endpoint for thread replies',
    ],
  },
] as const
