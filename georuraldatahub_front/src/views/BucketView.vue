<template>
  <section class="pa-4 pa-md-8">
    <header class="d-flex flex-wrap align-center justify-space-between ga-3 mb-4">
      <h1 class="text-h5 font-weight-bold">Bucket</h1>
      <v-btn prepend-icon="mdi-refresh" variant="outlined" :disabled="busy" @click="load">
        Atualizar
      </v-btn>
    </header>
    <p class="mb-4">
      Objetos sem vínculo com arquivos, versões ou relatórios do catálogo podem ser excluídos.
    </p>
    <v-alert v-if="error" type="error" variant="tonal" class="mb-4">{{ error }}</v-alert>
    <v-alert v-if="message" type="success" variant="tonal" class="mb-4">{{ message }}</v-alert>
    <v-text-field
      v-model="search"
      label="Buscar pelo nome do objeto"
      prepend-inner-icon="mdi-magnify"
      density="compact"
      variant="outlined"
      hide-details
      class="mb-4"
    />
    <v-data-table
      :headers="headers"
      :items="matching"
      :loading="loading"
      item-value="name"
      :items-per-page="20"
      no-data-text="Nenhum objeto encontrado."
    >
      <template #item.name="{ item }"
        ><span class="object-name">{{ item.name }}</span></template
      >
      <template #item.actions="{ item }">
        <v-btn
          color="error"
          variant="text"
          size="small"
          :disabled="busy"
          :aria-label="`Excluir ${item.name} do bucket`"
          @click="requestDeletion(item.name)"
          >Excluir</v-btn
        >
      </template>
    </v-data-table>
    <ConfirmDialog
      v-model="confirmOpen"
      title="Excluir objeto do bucket?"
      :message="`Confirme a exclusão de ${pending ?? ''}.`"
      @confirm="remove"
    />
  </section>
</template>

<script setup lang="ts">
import { computed, onDeactivated, onMounted, ref } from 'vue'
import axios from 'axios'
import ConfirmDialog from '@/components/ConfirmDialog.vue'
import { usePageRefresh } from '@/composables/pageData'
import { apiError } from '@/services/contracts'

const headers = [
  { title: 'Objeto', key: 'name' },
  { title: 'Ações', key: 'actions', sortable: false },
]
const objects = ref<string[]>([])
const search = ref('')
const loading = ref(false)
const deleting = ref(false)
const busy = computed(() => loading.value || deleting.value)
const error = ref('')
const message = ref('')
const pending = ref<string | null>(null)
const confirmOpen = ref(false)
const matching = computed(() => {
  const query = search.value.trim().toLowerCase()
  return objects.value
    .filter((name) => name.toLowerCase().includes(query))
    .map((name) => ({ name }))
})

async function load() {
  if (busy.value) return
  loading.value = true
  error.value = ''
  message.value = ''
  try {
    const { data } = await axios.get<string[]>('/bucket')
    objects.value = data
  } catch (cause) {
    error.value = apiError(cause, 'Não foi possível listar os objetos do bucket.')
  } finally {
    loading.value = false
  }
}

function requestDeletion(name: string) {
  pending.value = name
  confirmOpen.value = true
}

async function remove() {
  const name = pending.value
  if (!name || busy.value) return
  pending.value = null
  error.value = ''
  message.value = ''
  deleting.value = true
  try {
    await axios.delete('/bucket', { params: { objectName: name } })
    objects.value = objects.value.filter((object) => object !== name)
    message.value = 'Objeto excluído e registrado na auditoria.'
  } catch (cause) {
    error.value = apiError(cause, 'Não foi possível excluir o objeto.')
  } finally {
    deleting.value = false
  }
}
onMounted(() => void load())
usePageRefresh(load)
onDeactivated(() => {
  confirmOpen.value = false
  pending.value = null
})
</script>

<style scoped>
.object-name {
  overflow-wrap: anywhere;
}
</style>
