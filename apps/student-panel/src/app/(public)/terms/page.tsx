import { brand } from "@lms/config";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms of Service" };

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-16">
      <h1 className="font-headline text-4xl font-extrabold text-on-surface">Terms of Service</h1>
      <p className="mt-2 text-sm text-on-surface-variant">
        Last updated: {new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
      </p>

      <div className="prose prose-sm mt-10 max-w-none text-on-surface-variant">
        <Section title="1. Acceptance of Terms">
          By creating an account or using {brand.displayName}, you agree to be bound by these Terms of
          Service. If you do not agree to these terms, please do not use our platform.
        </Section>

        <Section title="2. Use of the Platform">
          You may use {brand.displayName} to enroll in courses, track your learning progress, and earn
          certificates. You are responsible for maintaining the confidentiality of your account
          credentials and for all activities that occur under your account.
        </Section>

        <Section title="3. Content and Intellectual Property">
          All course content, trademarks, and platform materials are the property of their respective
          owners. You may not reproduce, distribute, or create derivative works without express
          written permission. Your personal data and learning progress remain your own.
        </Section>

        <Section title="4. Payments and Refunds">
          Paid courses are subject to our 14-day refund policy. Refunds are processed to the original
          payment method within 5–10 business days. Free courses are available at no charge. Prices
          may change at any time without notice.
        </Section>

        <Section title="5. Prohibited Conduct">
          You agree not to: share account credentials, reproduce or redistribute paid course content,
          attempt to circumvent access controls, post or transmit harmful or unlawful content, or
          engage in any activity that disrupts the platform.
        </Section>

        <Section title="6. Termination">
          {brand.displayName} reserves the right to suspend or terminate accounts that violate these
          terms. You may also delete your account at any time through account settings.
        </Section>

        <Section title="7. Limitation of Liability">
          The platform is provided "as is" without warranties of any kind. {brand.displayName} is not
          liable for any indirect, incidental, or consequential damages arising from your use of the
          platform.
        </Section>

        <Section title="8. Changes to These Terms">
          We may update these Terms of Service from time to time. Continued use of the platform
          after changes take effect constitutes acceptance of the updated terms. We will notify
          users of material changes via email.
        </Section>

        <Section title="9. Contact Us">
          If you have questions about these terms, please contact us at{" "}
          <a href={`mailto:${brand.contact.supportEmail}`} className="text-primary hover:underline">
            {brand.contact.supportEmail}
          </a>.
        </Section>
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="font-headline text-lg font-bold text-on-surface">{title}</h2>
      <p className="mt-2 leading-relaxed">{children}</p>
    </section>
  );
}
