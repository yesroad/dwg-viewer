import type { AcApFindDatabaseLike, AcApFindLayoutsDatabaseLike } from '@mlightcad/cad-simple-viewer'
import type { AcDbBlockTableRecord, AcDbDatabase } from '@mlightcad/data-model'
import type { IsTextMatch } from './dwg/packedEntities'
import { getLazySource, listParsedEntities, readEntities } from './lazyEntities'

// 엔진의 문자 검색이 블록 안에서 읽는 객체의 이름. 블록 안의 치수, 지시선, 표에 적힌 문자는 엔진도 찾지 않음
const TEXT_TYPE_NAMES = new Set(['TEXT', 'MTEXT', 'INSERT', 'ATTRIB', 'ATTDEF'])

// 엔진의 문자 검색에 넘기는 도면. 찾는 문자가 없는 객체까지 모두 만들어 훑으면 100MB 도면에서 글자를 넣을 때마다 2초가 걸림
export function getSearchedDatabase(
  database: AcDbDatabase,
  isMatch: IsTextMatch,
): AcApFindDatabaseLike & AcApFindLayoutsDatabaseLike {
  const source = getLazySource(database)
  if (!source) return database
  const { blockTable, layerTable } = database.tables
  const blocks = [...blockTable.newIterator()]
  const parsedTextBlocks = blocks.filter((block) =>
    listParsedEntities(block).some(({ dxfTypeName }) => TEXT_TYPE_NAMES.has(dxfTypeName)),
  )
  const picked = source.packed.findTexts(isMatch, new Set(parsedTextBlocks.map(({ objectId }) => objectId)))
  const pick = (block: AcDbBlockTableRecord | undefined) => {
    const range = block && source.packed.getRange(block.objectId)
    return range ? { newIterator: () => readEntities(block, source, range, (at) => picked[at] === 1) } : block
  }
  return {
    objects: database.objects,
    tables: {
      layerTable,
      blockTable: {
        getAt: (name) => pick(blockTable.getAt(name)),
        getIdAt: (id) => pick(blocks.find(({ objectId }) => objectId === id)),
      },
    },
  }
}
