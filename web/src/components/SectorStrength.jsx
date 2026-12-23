import { useCallback, useMemo, useState } from 'react'
import { DEFAULT_SORT_KEY, sortSectors } from './SectorBits.jsx'
import SectionHeading from './SectionHeading.jsx'
import SectorCallouts from './SectorCallouts.jsx'
import SectorDetail from './SectorDetail.jsx'
import SectorMap from './SectorMap.jsx'
import SectorPulse from './SectorPulse.jsx'
import SectorTable from './SectorTable.jsx'

export default function SectorStrength({
  sectors,
  meta,
  current,
  benchmark,
  screener = null,
  screenerError = null,
  loadScreener = null,
}) {
  const list = useMemo(() => (Array.isArray(sectors) ? sectors : []), [sectors])
  const [sortKey, setSortKey] = useState(DEFAULT_SORT_KEY)
  const [sortDir, setSortDir] = useState('desc')
  const [selectedKey, setSelectedKey] = useState(null)

  const sorted = useMemo(() => sortSectors(list, sortKey, sortDir), [list, sortKey, sortDir])
  const selected = selectedKey ? list.find((sector) => sector.key === selectedKey) ?? null : null

  const handleSort = useCallback((columnKey) => {
    setSortKey((currentKey) => {
      if (currentKey === columnKey) {
        setSortDir((dir) => (dir === 'desc' ? 'asc' : 'desc'))
        return currentKey
      }
      setSortDir(columnKey === 'name' ? 'asc' : 'desc')
      return columnKey
    })
  }, [])

  const handleSortSelect = useCallback((columnKey) => {
    setSortKey(columnKey)
    setSortDir(columnKey === 'name' ? 'asc' : 'desc')
  }, [])

  const toggleDir = useCallback(() => {
    setSortDir((dir) => (dir === 'desc' ? 'asc' : 'desc'))
  }, [])

  const openSector = useCallback((key) => setSelectedKey(key), [])
  const closeSector = useCallback(() => setSelectedKey(null), [])

  if (list.length === 0) return null

  return (
    <section className="pt-12 sm:pt-16 lg:pt-20" aria-labelledby="sector-title">
      <SectionHeading
        id="sector-title"
        title="Sector strength"
        description={`How participation, one-week moves and three-month returns line up across the ${list.length} core NSE sectoral indices. Open any sector to see every stock it contains.`}
      />

      <div className="mt-6 sm:mt-8">
        <SectorCallouts sectors={list} current={current} benchmark={benchmark} />
      </div>

      <div className="mt-5 sm:mt-6">
        <SectorMap sectors={list} onSelect={openSector} />
        <SectorPulse sectors={list} onSelect={openSector} />
      </div>

      <SectorTable
        sectors={sorted}
        sortKey={sortKey}
        sortDir={sortDir}
        onSort={handleSort}
        onSortSelect={handleSortSelect}
        onToggleDir={toggleDir}
        onSelect={openSector}
        meta={meta}
      />

      {selected ? (
        <SectorDetail
          sector={selected}
          meta={meta}
          onClose={closeSector}
          screener={screener}
          screenerError={screenerError}
          loadScreener={loadScreener}
        />
      ) : null}
    </section>
  )
}
