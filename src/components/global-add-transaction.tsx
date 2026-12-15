"use client"

import { useState } from "react"
import { usePathname } from "next/navigation"
import { PlusIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { AddTransactionDialog } from "@/components/transactions/add-transaction-dialog"
import { useFinanceData } from "@/components/finance/finance-provider"

export function GlobalAddTransaction() {
  const [open, setOpen] = useState(false)
  const { refresh } = useFinanceData()
  const pathname = usePathname()

  if (pathname !== "/dashboard" && pathname !== "/transactions") return null

  return (
    <>
      <Button 
        type="button"
        size="icon"
        onClick={() => setOpen(true)} 
        aria-label="Nova transação"
        className="fixed right-5 bottom-28 z-30 size-12 rounded-full shadow-xl shadow-primary/35 transition-transform motion-safe:hover:scale-105 motion-safe:active:scale-95 md:right-6 md:bottom-6"
      >
        <PlusIcon className="size-5" />
      </Button>

      <AddTransactionDialog 
        open={open} 
        onOpenChange={setOpen} 
        onSaved={refresh} 
      />
    </>
  )
}
