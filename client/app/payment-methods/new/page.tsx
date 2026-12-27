import Link from 'next/link';
import {Button} from '@/components/ui/button';
export default function NewPaymentMethodPage() {
  return <div className="container mx-auto max-w-2xl space-y-4 p-6"><h2 className="text-2xl">Card payments</h2><p>You can enter your card securely in Stripe Checkout when paying for an order. Adding a saved card separately is currently unavailable.</p><Button asChild><Link href="/payment-methods">Back to payment methods</Link></Button></div>;
}
