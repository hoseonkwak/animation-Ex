import { writeFile, rename } from 'node:fs/promises'

// Readers always see the previous complete JSON or the next complete JSON.
// Windows scanners may temporarily deny either file operation.
async function retry(operation) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await operation()
    } catch (error) {
      if (!['EPERM', 'EBUSY', 'EACCES', 'UNKNOWN'].includes(error.code) || attempt >= 8) throw error
      await new Promise((resolve) => setTimeout(resolve, 100 * (attempt + 1)))
    }
  }
}
export async function atomicJson(file, value) {
  const temporary = file + '.next'
  const serialized = JSON.stringify(value, null, 2) + '\n'
  await retry(() => writeFile(temporary, serialized))
  await retry(() => rename(temporary, file))
}
