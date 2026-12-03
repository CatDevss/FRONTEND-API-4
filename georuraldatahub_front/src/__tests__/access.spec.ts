import { afterEach, describe, expect, it } from 'vitest'
import {
  roles,
  roleCan,
  can,
  setSessionUser,
  currentUserId,
  allowedNavigation,
  permissionRoles,
  type Role,
} from '@/access/session'
import { checkRouteAccess } from '@/router'
afterEach(() => setSessionUser(null))
const assume = (userType: Role) =>
  setSessionUser({ id: 17, name: 'Usuário de teste', userType, userStatus: 1 })
describe('role permissions and login integration boundary', () => {
  it.each(roles)(
    '%s can consult quarantine if operational, and only OPERADOR prepares corrections',
    (role) => {
      assume(role)
      expect(can('quarantine.read')).toBe(role !== 'AUDITOR')
      expect(can('quarantine.manage')).toBe(role === 'OPERADOR')
      expect(allowedNavigation().some((entry) => entry.to === '/quarantine')).toBe(
        role !== 'AUDITOR',
      )
      expect(checkRouteAccess('quarantine.read')).toEqual(
        role === 'AUDITOR' ? { name: 'access-required' } : true,
      )
    },
  )
  it.each(roles)('%s can only execute ingestion when it is OPERADOR', (role) => {
    assume(role)
    expect(can('ingestion.run')).toBe(role === 'OPERADOR')
    expect(checkRouteAccess('ingestion.run')).toEqual(
      role === 'OPERADOR' ? true : { name: 'access-required' },
    )
    expect(allowedNavigation().some((n) => n.to === '/new-load')).toBe(role === 'OPERADOR')
  })
  it.each(roles)('%s only manages dictionaries and official sources when it is GESTOR', (role) => {
    expect(roleCan(role, 'sources.create')).toBe(role === 'GESTOR')
    expect(roleCan(role, 'dictionaries.manage')).toBe(role === 'GESTOR')
    expect(roleCan(role, 'dictionaries.generate')).toBe(role === 'GESTOR' || role === 'OPERADOR')
  })
  it('allows Auditor only in audit and Manager to delete bucket objects', () => {
    assume('AUDITOR')
    expect(allowedNavigation().map((entry) => entry.to)).toEqual(['/auditoria'])
    expect(can('audit.read')).toBe(true)
    expect(can('files.read')).toBe(false)
    expect(can('bucket.delete')).toBe(false)
    assume('GESTOR')
    expect(can('audit.read')).toBe(false)
    expect(can('bucket.delete')).toBe(true)
  })
  it('allows Analyst to read operational data', () => {
    assume('ANALISTA')
    expect(can('files.read')).toBe(true)
    expect(can('datasets.read')).toBe(true)
    expect(can('map.read')).toBe(true)
    expect(can('datasets.manage')).toBe(false)
    expect(can('dictionaries.manage')).toBe(false)
  })
  it.each(roles)('allows original file downloads only for operational data roles (%s)', (role) => {
    expect(roleCan(role, 'files.download')).toBe(['GESTOR', 'OPERADOR', 'ANALISTA'].includes(role))
    expect(roleCan(role, 'files.publish')).toBe(['GESTOR', 'ANALISTA'].includes(role))
  })
  it('does not provide an implicit user or let an invalid/inactive role through', () => {
    setSessionUser(null)
    expect(currentUserId.value).toBeNull()
    expect(allowedNavigation()).toEqual([])
    expect(checkRouteAccess('files.read')).toEqual({ name: 'access-required' })
    setSessionUser({ id: 1, name: 'Inativo', userType: 'ADMIN', userStatus: 0 })
    expect(currentUserId.value).toBeNull()
    setSessionUser({ id: 1, name: 'Inválido', userType: 'UNKNOWN', userStatus: 1 })
    expect(currentUserId.value).toBeNull()
  })
  it('never gives ADMIN business write or approval rights through inheritance', () => {
    assume('ADMIN')
    expect(can('datasets.manage')).toBe(false)
    expect(can('dictionaries.manage')).toBe(false)
    expect(can('ingestion.run')).toBe(false)
    expect(Object.keys(permissionRoles).some((k) => k.includes('approv'))).toBe(false)
  })
})
