import * as React from 'react';
import { useTranslations } from 'next-intl';
import Container from '@/components/shared/Container';

export default function TermsPage() {
  const t = useTranslations();

  return (
    <Container>
      <div className="py-16 md:py-24 max-w-3xl mx-auto flex flex-col gap-8">
        <div className="flex flex-col gap-3">
          <h1 className="heading-display text-4xl text-ink md:text-5xl">
            {t('checkout.termsOfCraftsmanship', { fallback: 'Terms of Use & Privacy' })}
          </h1>
          <p className="text-ink-muted">
            Last Updated: May 2026
          </p>
        </div>

        <div className="prose prose-stone prose-a:text-primary hover:prose-a:text-primary-dark max-w-none text-ink">
          <p>
            Welcome to Artisan! These Terms of Use and Privacy Policy outline the rules and regulations for the use of our marketplace for freelance craftsmanship and generic e-commerce products, as well as how we handle your data.
          </p>

          <h2>1. Introduction</h2>
          <p>
            By accessing this website, we assume you accept these terms and conditions. Do not continue to use Artisan if you do not agree to take all of the terms and conditions stated on this page.
          </p>

          <h2>2. Freelance & E-commerce Services</h2>
          <p>
            Artisan provides a platform for artists and craftspeople to offer custom freelance services ("Commissions") and physical e-commerce goods. The quality and fulfillment of these services are the responsibility of the respective seller.
          </p>

          <h2>3. User Accounts</h2>
          <p>
            You are responsible for maintaining the confidentiality of your account and password. You agree to accept responsibility for all activities that occur under your account.
          </p>

          <h2>4. Payments & Refunds</h2>
          <p>
            Payments are securely processed via Stripe or PayPal. Custom freelance services may have varying refund policies depending on the progress of the work. For general e-commerce products, our standard 14-day return policy applies unless specified otherwise by the seller.
          </p>

          <h2>5. Intellectual Property</h2>
          <p>
            Unless otherwise stated, artists own the intellectual property rights for all material they upload to Artisan. All intellectual property rights are reserved. You may access this from Artisan for your own personal use subjected to restrictions set in these terms and conditions.
          </p>

          <h2>6. Privacy & Data Handling</h2>
          <p>
            We respect your privacy. Any personal information collected during your use of Artisan (such as your name, email, and shipping address) is used strictly for fulfilling orders and improving your experience. We do not sell your personal data to third parties. By using our platform, you consent to our secure data practices.
          </p>

          <p className="mt-8 text-sm italic text-ink-muted">
            Note: This is a placeholder Terms of Use & Privacy document for the Artisan platform. A legally binding document will be provided at a later time.
          </p>
        </div>
      </div>
    </Container>
  );
}
