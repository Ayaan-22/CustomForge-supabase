import type { Metadata } from 'next';
import type {ReactNode} from 'react';
import {RequireSession} from '@/components/require-session';

export const metadata: Metadata = {
  title: 'Checkout',
  robots: { index: false, follow: false },
};

export default function Layout({children}:{children:ReactNode}) {return <RequireSession>{children}</RequireSession>}
