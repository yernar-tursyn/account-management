<template>
  <div class="account-form">
    <div class="form-container">
      <div class="header">
        <div class="header-content">
          <h1>Учетные записи</h1>
          <p class="subtitle">Управление учетными записями системы</p>
        </div>
        <el-button type="primary" :icon="Plus" @click="addNewAccount" class="add-button">
          Добавить запись
        </el-button>
      </div>

      <div class="info-card">
        <el-icon class="info-icon"><InfoFilled /></el-icon>
        <span>Для указания нескольких меток для одной пары логин/пароль используйте разделитель ;</span>
      </div>

      <div class="accounts-container">
        <div v-if="accounts.length === 0" class="empty-state">
          <el-icon class="empty-icon"><Document /></el-icon>
          <h3>Нет учетных записей</h3>
          <p>Добавьте первую учетную запись, нажав кнопку "Добавить запись"</p>
        </div>

        <div v-else class="accounts-grid">
          <div
            v-for="(account, index) in accounts"
            :key="account.id"
            class="account-card"
          >
            <div class="card-header">
              <div class="account-type">
                <el-tag :type="account.type === 'LDAP' ? 'success' : 'primary'" size="small">
                  {{ account.type }}
                </el-tag>
              </div>
              <el-button
                type="danger"
                :icon="Delete"
                size="small"
                circle
                @click="deleteAccount(index)"
                class="delete-btn"
              />
            </div>

            <div class="card-content">
              <div class="form-group">
                <label>Метки</label>
                <el-input
                  v-model="account.labels"
                  placeholder="Введите метки"
                  maxlength="50"
                  show-word-limit
                  @blur="validateAndSave(index)"
                />
              </div>

              <div class="form-group">
                <label>Тип записи</label>
                <el-select
                  v-model="account.type"
                  placeholder="Выберите тип"
                  @change="validateAndSave(index)"
                  class="full-width"
                >
                  <el-option label="LDAP" value="LDAP" />
                  <el-option label="Локальная" value="Локальная" />
                </el-select>
              </div>

              <div class="form-group">
                <label>Логин</label>
                <el-input
                  v-model="account.login"
                  placeholder="Введите логин"
                  maxlength="100"
                  show-word-limit
                  :class="{ 'is-error': account.errors?.login }"
                  @blur="validateAndSave(index)"
                />
                <div v-if="account.errors?.login" class="error-message">
                  {{ account.errors.login }}
                </div>
              </div>

              <div class="form-group" v-if="account.type === 'Локальная'">
                <label>Пароль</label>
                <el-input
                  v-model="account.password"
                  :type="account.showPassword ? 'text' : 'password'"
                  placeholder="Введите пароль"
                  maxlength="100"
                  show-word-limit
                  :class="{ 'is-error': account.errors?.password }"
                  @blur="validateAndSave(index)"
                >
                  <template #suffix>
                    <el-icon @click="togglePasswordVisibility(index)" class="password-toggle">
                      <component :is="account.showPassword ? 'View' : 'Hide'" />
                    </el-icon>
                  </template>
                </el-input>
                <div v-if="account.errors?.password" class="error-message">
                  {{ account.errors.password }}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { Plus, Delete, View, Hide, InfoFilled, Document } from '@element-plus/icons-vue'
import { useAccountStore } from '@/stores/account'
import type { AccountFormData } from '@/types/account'

interface AccountFormItem extends AccountFormData {
  id: string
  showPassword: boolean
  errors?: Record<string, string>
}

const accountStore = useAccountStore()

const accounts = ref<AccountFormItem[]>([])

const loadAccounts = () => {
  accounts.value = accountStore.accounts.map(account => ({
    id: account.id,
    labels: account.labels.map(label => label.text).join('; '),
    type: account.type,
    login: account.login,
    password: account.password || '',
    showPassword: false,
    errors: {}
  }))
}

const addNewAccount = () => {
  const newAccount: AccountFormItem = {
    id: Date.now().toString(),
    labels: '',
    type: 'Локальная',
    login: '',
    password: '',
    showPassword: false,
    errors: {}
  }
  accounts.value.push(newAccount)
}

const validateAndSave = (index: number) => {
  const account = accounts.value[index]
  if (!account) return

  const formData: AccountFormData = {
    labels: account.labels,
    type: account.type,
    login: account.login,
    password: account.password
  }

  const validation = accountStore.validateAccount(formData)
  
  if (validation.isValid) {
    account.errors = {}
    if (accountStore.getAccountById(account.id)) {
      accountStore.updateAccount(account.id, formData)
    } else {
      const result = accountStore.addAccount(formData)
      if (result.success) {
        const lastAccount = accountStore.accounts[accountStore.accounts.length - 1]
        if (lastAccount) {
          account.id = lastAccount.id
        }
      } else {
        account.errors = result.errors
      }
    }
  } else {
    account.errors = validation.errors
  }
}

const deleteAccount = (index: number) => {
  const account = accounts.value[index]
  if (account && account.id) {
    accountStore.deleteAccount(account.id)
  }
  accounts.value.splice(index, 1)
}

const togglePasswordVisibility = (index: number) => {
  const account = accounts.value[index]
  if (account) {
    account.showPassword = !account.showPassword
  }
}

onMounted(() => {
  loadAccounts()
})
</script>

<style scoped>
.account-form {
  min-height: 100vh;
  width: 100%;
  padding: 20px;
  box-sizing: border-box;
}

.form-container {
  width: 100%;
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(10px);
  border-radius: 20px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
  padding: 40px;
  animation: slideUp 0.6s ease-out;
  box-sizing: border-box;
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 30px;
  gap: 20px;
}

.header-content h1 {
  margin: 0 0 8px 0;
  font-size: 32px;
  font-weight: 700;
  color: #1f2937;
}

.subtitle {
  margin: 0;
  color: #6b7280;
  font-size: 16px;
}

.add-button {
  background-color: #3b82f6;
  border: none;
  border-radius: 12px;
  padding: 12px 24px;
  font-weight: 600;
  transition: all 0.3s ease;
  box-shadow: 0 4px 15px rgba(59, 130, 246, 0.3);
}

.add-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 25px rgba(59, 130, 246, 0.4);
}

.info-card {
  display: flex;
  align-items: center;
  gap: 12px;
  background-color: #eff6ff;
  border: 1px solid #bfdbfe;
  border-radius: 12px;
  padding: 16px 20px;
  margin-bottom: 30px;
  color: #1e40af;
  font-size: 14px;
}

.info-icon {
  font-size: 18px;
  color: #3b82f6;
}

.accounts-container {
  min-height: 200px;
}

.empty-state {
  text-align: center;
  padding: 60px 20px;
  color: #6b7280;
}

.empty-icon {
  font-size: 64px;
  color: #d1d5db;
  margin-bottom: 20px;
}

.empty-state h3 {
  margin: 0 0 8px 0;
  font-size: 20px;
  font-weight: 600;
  color: #374151;
}

.empty-state p {
  margin: 0;
  font-size: 14px;
}

.accounts-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: 24px;
}

.account-card {
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 16px;
  overflow: hidden;
  transition: all 0.3s ease;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);
}

.account-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 12px 24px rgba(0, 0, 0, 0.1);
  border-color: #3b82f6;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  background-color: #f8fafc;
  border-bottom: 1px solid #e2e8f0;
}

.account-type {
  display: flex;
  align-items: center;
}

.delete-btn {
  transition: all 0.3s ease;
}

.delete-btn:hover {
  transform: scale(1.1);
}

.card-content {
  padding: 20px;
}

.form-group {
  margin-bottom: 20px;
}

.form-group:last-child {
  margin-bottom: 0;
}

.form-group label {
  display: block;
  margin-bottom: 8px;
  font-weight: 600;
  color: #374151;
  font-size: 14px;
}

.full-width {
  width: 100%;
}

.is-error {
  border-color: #ef4444 !important;
}

.error-message {
  color: #ef4444;
  font-size: 12px;
  margin-top: 6px;
  font-weight: 500;
}

.password-toggle {
  cursor: pointer;
  color: #6b7280;
  transition: color 0.3s ease;
}

.password-toggle:hover {
  color: #374151;
}

@media (max-width: 768px) {
  .account-form {
    padding: 10px;
  }
  
  .form-container {
    padding: 20px;
    border-radius: 16px;
  }
  
  .header {
    flex-direction: column;
    align-items: stretch;
    gap: 16px;
  }
  
  .header-content h1 {
    font-size: 24px;
  }
  
  .accounts-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }
  
  .card-content {
    padding: 16px;
  }
  
  .card-header {
    padding: 12px 16px;
  }
}

@media (max-width: 480px) {
  .account-form {
    padding: 5px;
  }
  
  .form-container {
    padding: 16px;
    border-radius: 12px;
  }
  
  .header-content h1 {
    font-size: 20px;
  }
  
  .subtitle {
    font-size: 14px;
  }
  
  .accounts-grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }
}
</style>