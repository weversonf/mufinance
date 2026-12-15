"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { motion, useReducedMotion } from "motion/react"
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  EyeIcon,
  EyeOffIcon,
  WalletIcon,
} from "lucide-react"
import { useFinanceData } from "@/components/finance/finance-provider"
import { usePrivacy } from "@/components/privacy-toggle"
import { cn } from "@/lib/utils"

const brl = (n: number) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
  }).format(n)

/** Contagem animada do saldo; respeita privacidade e prefers-reduced-motion. */
function AnimatedBalance({ value, hidden }: { value: number; hidden: boolean }) {
  const reduceMotion = useReducedMotion()
  const [display, setDisplay] = useState(value)
  const previous = useRef(value)

  useEffect(() => {
    const from = previous.current
    previous.current = value
    if (hidden || reduceMotion || from === value) {
      setDisplay(value)
      return
    }
    const start = performance.now()
    const duration = 700
    let frame = 0
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      setDisplay(from + (value - from) * eased)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [value, hidden, reduceMotion])

  if (hidden) return <>R$ •••••</>
  return <>{brl(display)}</>
}

/**
 * Faixa herói do dashboard (redesign nível 3).
 * Dados 100% reusados do finance-provider: walletBalance (mesmo saldo do
 * card de contas) e moneyMovementByPeriod["30d"] (mesmos totais do widget
 * Movimentação Financeira). Nenhuma regra de saldo nova.
 */
export function BalanceHero() {
  const { walletBalance, moneyMovementByPeriod, snapshot, loading } =
    useFinanceData()
  const { privacyMode, togglePrivacy } = usePrivacy()
  const reduceMotion = useReducedMotion()

  const totals = useMemo(() => {
    const data = moneyMovementByPeriod["30d"]
    const income = data.reduce((s, d) => s + d.moneyIn, 0)
    const expense = data.reduce((s, d) => s + d.moneyOut, 0)
    return { income, expense, net: income - expense }
  }, [moneyMovementByPeriod])

  // Mesma ressalva do card de contas: com lançamentos planejados/pendentes,
  // o saldo das contas pode incluí-los — não apresentar como efetivado.
  const hasPlanned = (snapshot?.transactions ?? []).some(
    (t) => t.status === "planned" || t.status === "pending",
  )

  const stats = [
    {
      label: "Receitas · 30 dias",
      value: totals.income,
      icon: ArrowDownLeftIcon,
      tone: "text-emerald-200",
    },
    {
      label: "Despesas · 30 dias",
      value: totals.expense,
      icon: ArrowUpRightIcon,
      tone: "text-rose-200",
    },
  ]

  return (
    <motion.section
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      aria-label="Resumo do saldo"
      className="relative overflow-hidden rounded-3xl bg-[linear-gradient(135deg,oklch(0.42_0.11_165),oklch(0.55_0.14_162)_55%,oklch(0.62_0.13_155))] text-white shadow-lg shadow-emerald-950/20 ring-1 ring-emerald-900/20 dark:bg-[linear-gradient(135deg,oklch(0.3_0.08_175),oklch(0.42_0.11_165)_55%,oklch(0.5_0.12_158))] dark:shadow-black/40"
    >
      {/* brilho discreto, sem gradiente pesado */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-16 size-64 rounded-full bg-white/10 blur-3xl"
      />
      <div className="relative flex flex-col gap-6 p-5 sm:p-7 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 space-y-2">
          <div className="flex items-center gap-2 text-emerald-50/90">
            <span className="flex size-7 items-center justify-center rounded-lg bg-white/15">
              <WalletIcon className="size-4" />
            </span>
            <p className="text-sm font-medium">Saldo total</p>
            <button
              type="button"
              onClick={togglePrivacy}
              aria-label={privacyMode ? "Mostrar valores" : "Ocultar valores"}
              className="ml-1 flex size-8 items-center justify-center rounded-lg text-emerald-50/90 transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none"
            >
              {privacyMode ? (
                <EyeOffIcon className="size-4" />
              ) : (
                <EyeIcon className="size-4" />
              )}
            </button>
          </div>

          {loading ? (
            <div
              aria-hidden
              className="h-11 w-56 animate-pulse rounded-lg bg-white/20 sm:h-14"
            />
          ) : hasPlanned && !privacyMode ? (
            <>
              <p className="text-4xl font-bold tracking-tight tabular-nums sm:text-5xl">
                <AnimatedBalance value={walletBalance.amount} hidden={false} />
              </p>
              <p className="max-w-md text-sm text-emerald-50/85">
                Saldo em revisão: há lançamentos planejados que podem estar
                incluídos no saldo das contas.
              </p>
            </>
          ) : (
            <p className="text-4xl font-bold tracking-tight tabular-nums sm:text-5xl">
              <AnimatedBalance
                value={walletBalance.amount}
                hidden={privacyMode}
              />
            </p>
          )}

          <p
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full bg-black/20 px-2.5 py-1 text-xs font-medium tabular-nums",
              totals.net >= 0 ? "text-emerald-100" : "text-rose-100",
            )}
          >
            {totals.net >= 0 ? (
              <ArrowDownLeftIcon className="size-3.5" />
            ) : (
              <ArrowUpRightIcon className="size-3.5" />
            )}
            Fluxo líquido 30 dias:{" "}
            {privacyMode
              ? "R$ •••••"
              : `${totals.net >= 0 ? "+" : ""}${brl(totals.net)}`}
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-3 lg:w-80 lg:shrink-0">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl bg-white/10 p-3.5 ring-1 ring-white/15 backdrop-blur-sm"
            >
              <dt className="flex items-center gap-1.5 text-xs font-medium text-emerald-50/85">
                <stat.icon className={cn("size-3.5", stat.tone)} />
                {stat.label}
              </dt>
              <dd className="mt-1.5 truncate text-lg font-bold tabular-nums">
                {privacyMode ? "R$ •••••" : brl(stat.value)}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </motion.section>
  )
}
