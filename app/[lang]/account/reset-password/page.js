import ResetPasswordClient from "./ResetPasswordClient";
export const dynamic = "force-dynamic";
export default async function ResetPasswordPage({ params }) {
  const { lang } = await params;
  return <ResetPasswordClient lang={lang} />;
}
