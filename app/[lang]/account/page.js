import AccountClient from "./AccountClient";

export const dynamic = "force-dynamic";

export default async function AccountPage({ params }) {
  const { lang } = await params;
  return <AccountClient lang={lang} />;
}
