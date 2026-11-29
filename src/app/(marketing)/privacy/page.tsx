import type { Metadata } from 'next'
import { LegalPage } from '../legal'

export const metadata: Metadata = { title: 'Privacy Policy' }

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy">
      <h2>What we collect</h2>
      <ul>
        <li>Account data: name, email, hashed password.</li>
        <li>
          Workspace content: conversations, customer contact details, notes and knowledge articles
          you or your customers submit.
        </li>
        <li>Usage data: feature usage counts used for plan limits.</li>
      </ul>
      <h2>How we use it</h2>
      <p>
        Only to provide and improve the service, process payments, and contact you about your
        account.
      </p>
      <h2>Sub-processors</h2>
      <ul>
        <li>Supabase (database, authentication), [region]</li>
        <li>Vercel (hosting)</li>
        <li>Anthropic (AI features, only when used)</li>
        <li>Stripe (payments)</li>
        <li>Resend (email delivery, if enabled)</li>
      </ul>
      <h2>Retention and deletion</h2>
      <p>
        Deleting a workspace permanently deletes its conversations, customers and articles. Account
        deletion requests: [privacy@yourdomain.com].
      </p>
      <h2>Security</h2>
      <p>
        Data is encrypted in transit, and every workspace is isolated by database row-level
        security.
      </p>
      <h2>Your rights</h2>
      <p>
        Depending on your location you may have rights to access, correct, export or delete your
        data. Contact [privacy@yourdomain.com].
      </p>
    </LegalPage>
  )
}
