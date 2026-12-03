import { computed, readonly, ref } from 'vue'
import type { IngestionUser } from '@/services/contracts'

export const roles = ['ADMIN', 'GESTOR', 'OPERADOR', 'ANALISTA', 'AUDITOR'] as const
export type Role = (typeof roles)[number]
export type SessionUser = Omit<IngestionUser, 'userType'> & { userType: Role }
const user = ref<SessionUser | null>(null)

// Ponto de integração com o login; não armazena credenciais.
export function setSessionUser(value: IngestionUser | null) {
  const next =
    value &&
    Number.isInteger(value.id) &&
    value.id > 0 &&
    value.userStatus === 1 &&
    roles.includes(value.userType as Role)
      ? {
          id: value.id,
          name: value.name,
          userStatus: value.userStatus,
          userType: value.userType as Role,
        }
      : null
  // Selecionar a mesma sessão preserva a página e as operações em andamento.
  if (JSON.stringify(user.value) !== JSON.stringify(next)) user.value = next
}
export const sessionUser = readonly(user)
export const currentUserId = computed(() => user.value?.id ?? null)
const readers: readonly Role[] = ['ADMIN', 'GESTOR', 'OPERADOR', 'ANALISTA']
const dataReaders = ['GESTOR', 'OPERADOR', 'ANALISTA'] as const
export const permissionRoles = {
  'files.read': readers,
  'files.download': dataReaders,
  'files.publish': ['GESTOR', 'ANALISTA'],
  'bucket.delete': ['GESTOR'],
  'audit.read': ['AUDITOR'],
  'sources.read': readers,
  'sources.create': ['GESTOR'],
  'sources.update': ['GESTOR', 'OPERADOR', 'ANALISTA'],
  'dictionaries.read': dataReaders,
  'dictionaries.manage': ['GESTOR'],
  'dictionaries.generate': ['GESTOR', 'OPERADOR'],
  'datasets.read': dataReaders,
  'datasets.manage': ['OPERADOR'],
  'reports.delete': ['ADMIN', 'GESTOR', 'OPERADOR', 'ANALISTA'],
  'map.read': dataReaders,
  'ingestion.run': ['OPERADOR'],
  'quarantine.read': readers,
  'quarantine.manage': ['OPERADOR'],
} as const satisfies Record<string, readonly Role[]>
export type Permission = keyof typeof permissionRoles
export function roleCan(role: Role | undefined, permission: Permission): boolean {
  return !!role && (permissionRoles[permission] as readonly Role[]).includes(role)
}
export function can(permission: Permission): boolean {
  return roleCan(user.value?.userType, permission)
}
export const navigation = [
  {
    title: 'Auditoria',
    icon: 'mdi-clipboard-text-search-outline',
    to: '/auditoria',
    permission: 'audit.read',
  },
  { title: 'Workspace geográfico', icon: 'mdi-map-outline', to: '/home', permission: 'map.read' },
  {
    title: 'Nova ingestão',
    icon: 'mdi-plus-circle-outline',
    to: '/new-load',
    permission: 'ingestion.run',
  },
  {
    title: 'Arquivos',
    icon: 'mdi-file-check-outline',
    to: '/file-uploads',
    permission: 'files.read',
  },
  {
    title: 'Bucket',
    icon: 'mdi-bucket-outline',
    to: '/bucket',
    permission: 'bucket.delete',
  },
  {
    title: 'Quarentena',
    icon: 'mdi-shield-alert-outline',
    to: '/quarantine',
    permission: 'quarantine.read',
  },
  { title: 'Conjuntos', icon: 'mdi-folder-outline', to: '/datasets', permission: 'datasets.read' },
  { title: 'Fontes', icon: 'mdi-database-outline', to: '/sources', permission: 'sources.read' },
  {
    title: 'Dicionários',
    icon: 'mdi-book-open-outline',
    to: '/dictionaries',
    permission: 'dictionaries.read',
  },
] as const
export function allowedNavigation() {
  return navigation.filter((item) => can(item.permission))
}
