'use client'

import { useState, useTransition } from 'react'
import { OperatingAreasPicker } from '@/components/operating-areas-picker'
import { updateOperatingAreas } from '@/actions/update-operating-areas'
import type { DistrictEntry } from '@/actions/resolve-district'
import type { BoostSummary } from '@/lib/boost-types'
import { BoostPanel } from './boost-panel'
import { StartPlanToBoostButton } from '../../subscription/subscription-buttons'

type Props = {
  initialAreas: DistrictEntry[]
  canBoost: boolean
  onTrial: boolean
  initialBoost: BoostSummary
  enabledDistricts: string[]
}

export function AreasForm({ initialAreas, canBoost, onTrial, initialBoost, enabledDistricts }: Props) {
  const [areas, setAreas] = useState<DistrictEntry[]>(initialAreas)
  const [savedAreaCodes, setSavedAreaCodes] = useState<string[]>(initialAreas.map(a => a.code))
  const [boost, setBoost] = useState<BoostSummary>(initialBoost)
  const [areaSaveState, setAreaSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [areaError, setAreaError] = useState<string | null>(null)
  const [isAreaPending, startAreaTransition] = useTransition()

  function handleSaveAreas() {
    startAreaTransition(async () => {
      setAreaSaveState('saving')
      setAreaError(null)
      const codes = areas.map(a => a.code)
      const result = await updateOperatingAreas(codes)
      if (result.success) {
        setSavedAreaCodes(codes)
        if (result.boost) setBoost(result.boost)
        setAreaSaveState('saved')
        setTimeout(() => setAreaSaveState('idle'), 3000)
      } else {
        setAreaSaveState('error')
        setAreaError(result.error)
      }
    })
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-semibold text-brand-navy mb-1">Operating Areas</h2>
        <p className="text-sm text-gray-500 mb-4">
          Clients searching in these postcode districts will find your profile.
        </p>

        <OperatingAreasPicker value={areas} onChange={setAreas} />

        {areaError && <p className="mt-3 text-sm text-red-600">{areaError}</p>}

        {canBoost && boost.boosted.some(d => !areas.some(a => a.code === d)) && (
          <p className="mt-3 text-sm text-amber-700">
            You have removed a boosted district. Saving will switch its boost off.
          </p>
        )}

        <button
          type="button"
          onClick={handleSaveAreas}
          disabled={isAreaPending}
          className="mt-5 w-full rounded-lg bg-brand-amber px-4 py-3 text-base font-semibold text-brand-navy transition-opacity hover:opacity-90 disabled:opacity-40"
        >
          {areaSaveState === 'saving' ? 'Saving…' : areaSaveState === 'saved' ? 'Saved!' : 'Save operating areas'}
        </button>
      </div>

      {canBoost ? (
        <BoostPanel areaCodes={savedAreaCodes} summary={boost} onSummary={setBoost} enabledDistricts={enabledDistricts} />
      ) : (
        <div className="rounded-2xl border border-gray-200 bg-white p-5 text-sm text-gray-600 shadow-sm">
          <h2 className="text-base font-semibold text-brand-navy">Boosted Districts</h2>
          <p className="mt-1">
            Show at the top of search results in any of your districts, for £10 a month per district.
          </p>
          <p className="mt-2">
            {onTrial
              ? 'You can boost now. It starts your plan today at £19.99 a month, which ends your free trial, and you then choose the districts to boost.'
              : 'Boosting needs the plan at £19.99 a month. Start it and you can then choose the districts to boost.'}
          </p>
          <div className="mt-4"><StartPlanToBoostButton /></div>
        </div>
      )}
    </div>
  )
}
