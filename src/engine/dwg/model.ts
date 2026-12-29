import type { AcDbLibreDwgConverter } from '@mlightcad/libredwg-converter'

// DWG 파서가 파일에서 읽어 낸 자료. 파서의 타입은 가져올 수 없어 변환기의 인자에서 얻음
export type Model = Parameters<AcDbLibreDwgConverter['processBlockTables']>[0]
export type ParsedEntity = Model['tables']['BLOCK_RECORD']['entries'][number]['entities'][number]
