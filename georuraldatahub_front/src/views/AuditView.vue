<template>
  <section class="audit-page">
    <header class="audit-heading">
      <div>
        <h1>Auditoria</h1>
        <p>Consulte o histórico de operações do GeoRural DataHub.</p>
      </div>
      <v-btn prepend-icon="mdi-refresh" variant="outlined" :disabled="loading" @click="load()">
        Atualizar
      </v-btn>
    </header>

    <div class="metrics" aria-label="Indicadores dos registros filtrados">
      <article v-for="metric in metrics" :key="metric.key" class="metric">
        <div class="metric-icon" :class="metric.key"><v-icon :icon="metric.icon" size="21" /></div>
        <div>
          <span>{{ metric.label }}</span>
          <strong>{{ summary ? formatNumber(summary[metric.key]) : '—' }}</strong>
        </div>
      </article>
    </div>

    <v-alert v-if="error" type="error" variant="tonal" class="mb-4" role="alert">
      {{ error }}
    </v-alert>

    <section class="audit-panel" aria-labelledby="audit-events">
      <header class="panel-header">
        <div>
          <h2 id="audit-events">Registro de eventos</h2>
          <p>Contagens e registros do período e dos filtros aplicados.</p>
        </div>
        <v-btn
          prepend-icon="mdi-download"
          variant="text"
          size="small"
          :disabled="loading || !entries.length"
          @click="exportPage"
        >
          CSV desta página
        </v-btn>
      </header>

      <form class="filters" @submit.prevent="applyFilters">
        <div class="filter-fields">
          <v-text-field
            v-model="filters.q"
            label="Buscar eventos"
            placeholder="Usuário, entidade, detalhes ou ID"
            prepend-inner-icon="mdi-magnify"
            maxlength="200"
            clearable
            v-bind="fieldProps"
            class="search-field"
          />
          <v-select
            v-model="filters.action"
            label="Tipo de ação"
            :items="actions"
            clearable
            v-bind="fieldProps"
          />
          <v-select
            v-model="filters.entity"
            label="Entidade"
            :items="entityOptions"
            clearable
            v-bind="fieldProps"
          />
          <v-text-field
            v-model="filters.from"
            label="Data inicial"
            type="date"
            v-bind="fieldProps"
          />
          <v-text-field v-model="filters.to" label="Data final" type="date" v-bind="fieldProps" />
        </div>
        <div class="filter-actions">
          <span v-if="activeFilters" class="muted"
            >{{ activeFilters }}
            {{ activeFilters === 1 ? 'filtro aplicado' : 'filtros aplicados' }}</span
          >
          <v-btn
            type="button"
            variant="text"
            size="small"
            :disabled="loading"
            @click="clearFilters"
          >
            Limpar
          </v-btn>
          <v-btn type="submit" color="primary" variant="flat" size="small" :loading="loading">
            Aplicar filtros
          </v-btn>
        </div>
      </form>

      <v-progress-linear
        v-if="loading"
        indeterminate
        color="primary"
        aria-label="Carregando eventos"
      />
      <div class="table-wrap" :aria-busy="loading">
        <table aria-label="Eventos de auditoria">
          <thead>
            <tr>
              <th scope="col">Evento</th>
              <th scope="col">Ação</th>
              <th scope="col">Entidade</th>
              <th scope="col">Usuário</th>
              <th scope="col">Detalhes</th>
              <th scope="col" aria-label="Abrir evento"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="entry in entries" :key="entry.id">
              <td class="event-id">
                <strong>#{{ entry.id }}</strong>
                <span>{{ quarantineDate(entry.timestamp) }}</span>
              </td>
              <td>
                <span class="action-badge" :class="actionStyles[entry.action]">{{
                  actionLabel(entry.action)
                }}</span>
              </td>
              <td class="entity">{{ entityLabel(entry.entity) }}</td>
              <td>{{ actorLabel(entry) }}</td>
              <td>
                <span class="event-preview">{{ entry.details ?? '—' }}</span>
              </td>
              <td>
                <v-btn
                  icon="mdi-chevron-right"
                  size="small"
                  variant="text"
                  :aria-label="`Abrir evento ${entry.id}`"
                  @click="selected = entry"
                />
              </td>
            </tr>
            <tr v-if="!entries.length">
              <td colspan="6" class="empty">
                {{
                  loading
                    ? 'Carregando eventos…'
                    : error
                      ? 'A consulta não pôde ser concluída.'
                      : 'Nenhum evento encontrado com esses filtros.'
                }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <footer class="panel-footer">
        <span class="muted" aria-live="polite">{{ rangeLabel }}</span>
        <div class="pagination">
          <v-btn
            variant="text"
            size="small"
            :disabled="loading || page === 0"
            @click="load(page - 1)"
            >Anterior</v-btn
          >
          <span>Página {{ page + 1 }}</span>
          <v-btn variant="text" size="small" :disabled="loading || !hasNext" @click="load(page + 1)"
            >Próxima</v-btn
          >
        </div>
      </footer>
    </section>

    <v-dialog
      :model-value="selected !== null"
      max-width="620"
      scrollable
      @update:model-value="
        (open) => {
          if (!open) selected = null
        }
      "
    >
      <v-card v-if="selected" class="event-dialog">
        <v-card-title>Evento #{{ selected.id }}</v-card-title>
        <v-card-text>
          <dl class="event-fields">
            <div>
              <dt>Data e hora</dt>
              <dd>{{ quarantineDate(selected.timestamp) }}</dd>
            </div>
            <div>
              <dt>Ação</dt>
              <dd>{{ actionLabel(selected.action) }}</dd>
            </div>
            <div>
              <dt>Entidade</dt>
              <dd>{{ entityLabel(selected.entity) }}</dd>
            </div>
            <div>
              <dt>Usuário</dt>
              <dd>{{ actorLabel(selected) }}</dd>
            </div>
            <div>
              <dt>ID do usuário</dt>
              <dd>{{ selected.userId ?? '—' }}</dd>
            </div>
            <div>
              <dt>ID do arquivo</dt>
              <dd>{{ selected.fileId ?? '—' }}</dd>
            </div>
            <div>
              <dt>ID da ingestão</dt>
              <dd>{{ selected.ingestionId ?? '—' }}</dd>
            </div>
          </dl>
          <h3>Detalhes do evento</h3>
          <p class="event-details">{{ selected.details ?? 'Nenhum detalhe registrado.' }}</p>
        </v-card-text>
        <v-card-actions><v-spacer /><v-btn @click="selected = null">Fechar</v-btn></v-card-actions>
      </v-card>
    </v-dialog>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import axios from 'axios'
import { apiError } from '@/services/contracts'
import { download, reportCsv } from '@/services/environmentalReport'
import { quarantineDate } from '@/services/quarantine'

interface AuditEntry {
  id: number
  timestamp: string | null
  entity: string | null
  action: string
  userId: number | null
  userName: string | null
  fileId: number | null
  ingestionId: number | null
  details: string | null
}
interface AuditSummary {
  total: number
  inclusions: number
  updates: number
  deletions: number
}
interface AuditPage {
  content: AuditEntry[]
  page: number
  hasNext: boolean
  summary: AuditSummary
}

const metrics = [
  { key: 'total', label: 'Eventos', icon: 'mdi-clipboard-text-outline' },
  { key: 'inclusions', label: 'Inclusões', icon: 'mdi-plus-circle-outline' },
  { key: 'updates', label: 'Alterações', icon: 'mdi-pencil-outline' },
  { key: 'deletions', label: 'Exclusões', icon: 'mdi-delete-outline' },
] as const
const actionLabels: Record<string, string> = {
  INSERT: 'Inclusão',
  UPDATE: 'Alteração',
  DELETE: 'Exclusão',
}
const actionStyles: Record<string, string> = {
  INSERT: 'inclusions',
  UPDATE: 'updates',
  DELETE: 'deletions',
}
const actions = Object.entries(actionLabels).map(([value, title]) => ({ title, value }))
const fieldProps = { variant: 'outlined', density: 'compact', hideDetails: true } as const
const formatNumber = new Intl.NumberFormat('pt-BR').format
const PAGE_SIZE = 25
const emptyFilters = () => ({ q: '', action: '', entity: '', from: '', to: '' })
const filters = ref(emptyFilters())
const applied = ref(emptyFilters())
const activeFilters = computed(() => Object.values(applied.value).filter(Boolean).length)
const entries = ref<AuditEntry[]>([])
const summary = ref<AuditSummary | null>(null)
const entities = ref<string[]>([])
const entityOptions = computed(() =>
  entities.value.map((value) => ({ value, title: entityLabel(value) })),
)
const selected = ref<AuditEntry | null>(null)
const page = ref(0)
const hasNext = ref(false)
const loading = ref(false)
const error = ref('')
const rangeLabel = computed(() => {
  if (!summary.value) return ''
  if (!entries.value.length) return `${formatNumber(summary.value.total)} eventos`
  const start = page.value * PAGE_SIZE + 1
  return `${formatNumber(start)}–${formatNumber(start + entries.value.length - 1)} de ${formatNumber(summary.value.total)} eventos`
})

function entityLabel(value: string | null) {
  const labels: Record<string, string> = {
    INGESTAO: 'Ingestão',
    VERSAO: 'Versão',
    USUARIO: 'Usuário',
    CONJUNTO_ARQUIVO: 'Arquivo do conjunto',
  }
  if (!value) return '—'
  return (
    labels[value] ?? value.charAt(0) + value.slice(1).toLocaleLowerCase('pt-BR').replace(/_/g, ' ')
  )
}

function actionLabel(action: string) {
  return actionLabels[action] ?? action
}

function actorLabel(entry: AuditEntry) {
  if (entry.userName) return entry.userName
  return entry.userId === null ? 'Sem usuário vinculado' : `Usuário #${entry.userId}`
}

async function load(next = page.value, scope = applied.value) {
  if (loading.value) return
  loading.value = true
  error.value = ''
  try {
    const params = Object.fromEntries(Object.entries(scope).filter(([, value]) => value))
    const { data } = await axios.get<AuditPage>('/auditorias', {
      params: { ...params, page: next, size: PAGE_SIZE },
    })
    entries.value = data.content
    summary.value = data.summary
    page.value = data.page
    hasNext.value = data.hasNext
    applied.value = scope
  } catch (cause) {
    error.value = apiError(cause, 'Não foi possível consultar a auditoria.')
  } finally {
    loading.value = false
  }
}

function applyFilters() {
  const scope = Object.fromEntries(
    Object.entries(filters.value).map(([key, value]) => [key, value?.trim() ?? '']),
  ) as ReturnType<typeof emptyFilters>
  if (scope.from && scope.to && scope.from > scope.to) {
    error.value = 'A data final deve ser igual ou posterior à inicial.'
    return
  }
  void load(0, scope)
}

function clearFilters() {
  filters.value = emptyFilters()
  void load(0, emptyFilters())
}

function exportPage() {
  const rows = entries.value.map((entry) => [
    entry.id,
    entry.timestamp ?? '',
    entry.entity ?? '',
    actionLabel(entry.action),
    entry.userId ?? '',
    entry.userName ?? '',
    entry.fileId ?? '',
    entry.ingestionId ?? '',
    entry.details ?? '',
  ])
  const csv = reportCsv([
    [
      'Evento',
      'Data e hora',
      'Entidade',
      'Ação',
      'ID do usuário',
      'Usuário',
      'ID do arquivo',
      'ID da ingestão',
      'Detalhes',
    ],
    ...rows,
  ])
  download(
    new Blob([csv], { type: 'text/csv;charset=utf-8' }),
    `auditoria-pagina-${page.value + 1}.csv`,
  )
}

onMounted(() => {
  void load()
  void axios
    .get<string[]>('/auditorias/entidades')
    .then(({ data }) => {
      entities.value = data
    })
    .catch(() => {
      /* A busca por texto e os demais filtros continuam disponíveis. */
    })
})
</script>

<style scoped>
.audit-page {
  --audit-border: rgba(231, 218, 207, 0.13);
  --audit-muted: #b8aca6;
  padding: clamp(16px, 3.2vw, 42px);
  max-width: 1500px;
  margin-inline: auto;
}
.audit-heading,
.panel-header,
.panel-footer,
.filter-actions,
.pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.audit-heading {
  margin-bottom: 24px;
}
.audit-heading h1 {
  font-size: clamp(1.7rem, 3vw, 2.35rem);
  line-height: 1.2;
  letter-spacing: -0.035em;
}
.audit-heading p,
.panel-header p {
  color: var(--audit-muted);
  font-size: 0.91rem;
  margin-top: 5px;
}
.metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 22px;
}
.metric,
.audit-panel {
  background: #181517;
  border: 1px solid var(--audit-border);
  border-radius: 14px;
}
.metric {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 15px;
}
.metric-icon {
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  flex: 0 0 42px;
  border-radius: 10px;
}
.metric span {
  display: block;
  color: var(--audit-muted);
  font-size: 0.83rem;
}
.metric strong {
  display: block;
  font-size: 1.55rem;
  line-height: 1.25;
  font-variant-numeric: tabular-nums;
}
.total {
  background: #462a1c;
  color: #ffc099;
}
.inclusions {
  background: #203b32;
  color: #a3e2c0;
}
.updates {
  background: #443522;
  color: #ffda94;
}
.deletions {
  background: #462a32;
  color: #ffb1bd;
}
.audit-panel {
  overflow: hidden;
}
.panel-header,
.filters,
.panel-footer {
  padding: 16px 19px;
}
.panel-header h2 {
  font-size: 1.12rem;
  font-weight: 650;
}
.filters {
  border-block: 1px solid var(--audit-border);
  background: #1d191b;
}
.filter-fields {
  display: grid;
  grid-template-columns: minmax(220px, 2fr) repeat(4, minmax(130px, 1fr));
  gap: 10px;
}
.filter-actions {
  justify-content: flex-end;
  margin-top: 11px;
}
.table-wrap {
  overflow-x: auto;
}
table {
  width: 100%;
  min-width: 730px;
  border-collapse: collapse;
  text-align: left;
}
th,
td {
  padding: 11px 12px;
  border-bottom: 1px solid var(--audit-border);
}
th:first-child,
td:first-child {
  padding-left: 19px;
}
th {
  font-size: 0.75rem;
  color: var(--audit-muted);
  background: #201b1d;
}
td {
  font-size: 0.86rem;
}
tbody tr:hover {
  background: #241e20;
}
.event-id {
  min-width: 145px;
  font-variant-numeric: tabular-nums;
}
.event-id span {
  display: block;
  color: var(--audit-muted);
  font-size: 0.74rem;
  white-space: nowrap;
}
.entity {
  min-width: 120px;
}
.action-badge {
  display: inline-block;
  border-radius: 999px;
  padding: 3px 9px;
  font-weight: 600;
  font-size: 0.76rem;
}
.event-preview {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  overflow-wrap: anywhere;
}
.empty {
  padding: 35px 16px;
  text-align: center;
  color: var(--audit-muted);
}
.muted,
.pagination {
  font-size: 0.82rem;
  color: var(--audit-muted);
}
.event-dialog {
  background: #211b1e;
}
.event-fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 15px;
  margin: 0 0 22px;
}
.event-fields dt {
  color: var(--audit-muted, #b8aca6);
  font-size: 0.78rem;
}
.event-fields dd {
  margin: 2px 0 0;
  overflow-wrap: anywhere;
}
.event-details {
  margin-top: 8px;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
@media (max-width: 1100px) {
  .filter-fields {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .search-field {
    grid-column: 1 / -1;
  }
}
@media (max-width: 650px) {
  .metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .metric {
    padding: 10px;
  }
  .metric-icon {
    width: 34px;
    height: 34px;
    flex-basis: 34px;
  }
}
</style>
