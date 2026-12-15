"use client"

import { useState, useCallback, useEffect } from "react"
import {
  DndContext,
  pointerWithin,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
} from "@dnd-kit/core"
import {
  arrayMove,
  SortableContext,
  useSortable,
} from "@dnd-kit/sortable"
import { Button } from "@/components/ui/button"
import { GripVerticalIcon, LayoutGridIcon, LockIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { ForecastOverview } from "@/components/dashboard/forecast-overview"
import { AccountCards } from "@/components/dashboard/account-cards"
import { QuickTransfer } from "@/components/dashboard/quick-transfer"
import { SpendingLimit } from "@/components/dashboard/spending-limit"
import { MoneyMovement } from "@/components/dashboard/money-movement"
import { RecentTransactions } from "@/components/dashboard/recent-transactions"
import { HealthScore } from "@/components/dashboard/health-score"
import { useDashboardCustomizer } from "@/components/dashboard/dashboard-customizer-context"
import { BalanceHero } from "@/components/dashboard/balance-hero"
import { motion, useReducedMotion } from "motion/react"

type WidgetSize = "sm" | "lg" | "full"

type Block = {
  id: string
  label: string
  size: WidgetSize
  component: React.ReactNode
}

const defaultBlocks: Block[] = [
  { id: "financial-overview", label: "Visão Geral Financeira", size: "lg", component: <ForecastOverview /> },
  { id: "account-cards", label: "Cartões de Contas", size: "sm", component: <AccountCards /> },
  { id: "transfer-spending", label: "Transferência e Limites", size: "sm", component: <div className="flex flex-col gap-4 [&>*]:flex-1"><QuickTransfer /><SpendingLimit /></div> },
  { id: "money-movement", label: "Movimentação Financeira", size: "sm", component: <MoneyMovement /> },
  { id: "health-score", label: "Saúde Financeira", size: "sm", component: <HealthScore /> },
  { id: "recent-transactions", label: "Transações recentes", size: "full", component: <RecentTransactions /> },
]

const sizeClass: Record<WidgetSize, string> = {
  sm: "col-span-12 lg:col-span-4",
  lg: "col-span-12 lg:col-span-8",
  full: "col-span-12",
}

const STORAGE_KEY = "vault-dashboard-order"

// ── Null strategy: let CSS Grid handle layout, not dnd-kit transforms ──
const nullStrategy = () => null

function SortableWidget({
  block,
  editing,
  index,
}: {
  block: Block
  editing: boolean
  index: number
}) {
  const reduceMotion = useReducedMotion()
  const { attributes, listeners, setNodeRef, isDragging } = useSortable({
    id: block.id,
    disabled: !editing,
  })

  return (
    <motion.div
      ref={setNodeRef}
      initial={reduceMotion ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: isDragging ? 0.3 : 1, y: 0 }}
      transition={{
        duration: 0.4,
        delay: reduceMotion ? 0 : Math.min(index, 6) * 0.06,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={cn(
        sizeClass[block.size],
        "relative",
        editing && !isDragging && "rounded-2xl ring-2 ring-dashed ring-primary/30",
      )}
    >
      {editing && (
        <div
          {...attributes}
          {...listeners}
          className="absolute -top-3 left-1/2 z-10 flex -translate-x-1/2 cursor-grab items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[10px] font-medium text-primary-foreground shadow-md active:cursor-grabbing"
        >
          <GripVerticalIcon className="size-3" />
          {block.label}
        </div>
      )}
      <div className={cn("h-full [&>*]:h-full", editing && "pointer-events-none select-none")}>
        {block.component}
      </div>
    </motion.div>
  )
}

export function DashboardCustomizer() {
  const customizer = useDashboardCustomizer()
  const editing = customizer?.editing ?? false

  const [blocks, setBlocks] = useState(() => {
    if (typeof window === "undefined") return defaultBlocks
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const order: string[] = JSON.parse(saved)
        const reordered = order
          .map((id) => defaultBlocks.find((b) => b.id === id))
          .filter(Boolean) as Block[]
        for (const b of defaultBlocks) {
          if (!reordered.find((r) => r.id === b.id)) reordered.push(b)
        }
        return reordered
      }
    } catch {}
    return defaultBlocks
  })
  const [activeId, setActiveId] = useState<string | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  )

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string)
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    setActiveId(null)
    if (!over || active.id === over.id) return
    setBlocks((prev) => {
      const oldIndex = prev.findIndex((b) => b.id === active.id)
      const newIndex = prev.findIndex((b) => b.id === over.id)
      if (oldIndex === -1 || newIndex === -1) return prev
      const next = arrayMove(prev, oldIndex, newIndex)
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next.map((b) => b.id)))
      return next
    })
  }

  const handleDragCancel = () => {
    setActiveId(null)
  }

  const handleReset = useCallback(() => {
    setBlocks(defaultBlocks)
    localStorage.removeItem(STORAGE_KEY)
  }, [])

  useEffect(() => {
    if (customizer?.registerReset) {
      customizer.registerReset(handleReset)
    }
  }, [customizer, handleReset])

  const activeBlock = blocks.find((b) => b.id === activeId)

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-5 p-4 pt-4 sm:p-6 sm:pt-5">
      <BalanceHero />
      {/* Edit toggle — dentro do dashboard, como no template */}
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-lg font-bold tracking-tight sm:text-xl">
          Visão geral
        </h1>
        <div className="flex items-center gap-2">
        {editing && (
          <Button
            variant="ghost"
            size="sm"
            className="h-7 text-xs text-muted-foreground"
            onClick={handleReset}
          >
            Restaurar layout
          </Button>
        )}
        <Button
          variant={editing ? "default" : "outline"}
          size="sm"
          className="h-7 gap-1.5 text-xs"
          onClick={() => customizer?.setEditing(!editing)}
        >
          {editing ? (
            <>
              <LockIcon className="size-3" />
              Bloquear
            </>
          ) : (
            <>
              <LayoutGridIcon className="size-3" />
              Personalizar
            </>
          )}
        </Button>
        </div>
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={pointerWithin}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={handleDragCancel}
      >
        <SortableContext
          items={blocks.map((b) => b.id)}
          strategy={nullStrategy}
        >
          <div className="grid grid-cols-12 gap-4 sm:gap-5">
            {blocks.map((block, index) => (
              <SortableWidget
                key={block.id}
                block={block}
                editing={editing}
                index={index}
              />
            ))}
          </div>
        </SortableContext>

        {/* Drag overlay — renders outside the grid, no distortion */}
        <DragOverlay dropAnimation={{ duration: 200, easing: "ease" }}>
          {activeBlock ? (
            <div className="rounded-xl bg-card p-4 shadow-2xl ring-2 ring-primary/30 rotate-[1deg] scale-[1.02]">
              <p className="text-sm font-medium text-muted-foreground">
                {activeBlock.label}
              </p>
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  )
}
