import { Page } from "@/components/ui/app-shell"
import { requireUser } from "@/lib/auth/session"
import { T } from "@/lib/terms"

export default async function HomePage() {
  await requireUser()
  return (
    <Page>
      <h1 className="text-2xl font-bold">{T.nav.home}</h1>
    </Page>
  )
}
