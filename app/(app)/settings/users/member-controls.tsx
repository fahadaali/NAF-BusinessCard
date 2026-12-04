"use client"

import * as React from "react"

import { Button } from "@/components/ui/button"
import { Select } from "@/components/ui/select"
import { setMemberActive, setMemberRole } from "@/lib/actions/members"
import { ROLES } from "@/lib/auth/roles"
import { T } from "@/lib/terms"

export function MemberControls({
  userId,
  role,
  active,
  isSelf,
}: {
  userId: string
  role: string
  active: boolean
  isSelf: boolean
}) {
  const [pending, start] = React.useTransition()
  const [message, setMessage] = React.useState<string | null>(null)

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select
        size="sm"
        aria-label={T.members.colRole}
        defaultValue={role}
        disabled={pending || isSelf}
        wrapperClassName="w-auto"
        onChange={(e) => {
          const next = e.target.value
          start(async () => setMessage((await setMemberRole(userId, next)).message))
        }}
      >
        {ROLES.map((r) => (
          <option key={r} value={r}>
            {T.roles[r]}
          </option>
        ))}
      </Select>
      {isSelf ? null : (
        <Button
          size="sm"
          variant={active ? "outline" : "default"}
          disabled={pending}
          onClick={() => start(async () => setMessage((await setMemberActive(userId, !active)).message))}
        >
          {active ? T.members.revoke : T.members.grant}
        </Button>
      )}
      <span role="status" className="text-sm text-muted-foreground">
        {message}
      </span>
    </div>
  )
}
