import type { BackupProblem } from '@/types/backup'

// 백업 파일을 받아들이지 못한 이유
export class BackupError extends Error {
  readonly problem: BackupProblem | 'tooLarge'

  constructor(problem: BackupProblem | 'tooLarge') {
    super(`백업 오류: ${problem}`)
    this.name = 'BackupError'
    this.problem = problem
  }
}
