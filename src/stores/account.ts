import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import type { Account, AccountFormData, Label } from '@/types/account'

const STORAGE_KEY = 'account-management-accounts'

export const useAccountStore = defineStore('account', () => {
  const accounts = ref<Account[]>([])

  const loadFromStorage = () => {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      try {
        accounts.value = JSON.parse(stored)
      } catch (error) {
        console.error('Failed to load accounts from storage:', error)
        accounts.value = []
      }
    }
  }

  const saveToStorage = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(accounts.value))
    } catch (error) {
      console.error('Failed to save accounts to storage:', error)
    }
  }

  const parseLabels = (labelsString: string): Label[] => {
    if (!labelsString.trim()) return []
    return labelsString
      .split(';')
      .map(label => label.trim())
      .filter(label => label.length > 0)
      .map(text => ({ text }))
  }

  const validateAccount = (formData: AccountFormData): { isValid: boolean; errors: Record<string, string> } => {
    const errors: Record<string, string> = {}

    if (!formData.login.trim()) {
      errors.login = 'Логин обязателен для заполнения'
    } else if (formData.login.length > 100) {
      errors.login = 'Логин не должен превышать 100 символов'
    }

    if (formData.type === 'Локальная') {
      if (!formData.password.trim()) {
        errors.password = 'Пароль обязателен для заполнения'
      } else if (formData.password.length > 100) {
        errors.password = 'Пароль не должен превышать 100 символов'
      }
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors
    }
  }

  const addAccount = (formData: AccountFormData) => {
    const validation = validateAccount(formData)
    if (!validation.isValid) {
      return { success: false, errors: validation.errors }
    }

    const newAccount: Account = {
      id: Date.now().toString(),
      labels: parseLabels(formData.labels),
      type: formData.type,
      login: formData.login.trim(),
      password: formData.type === 'Локальная' ? formData.password : null
    }

    accounts.value.push(newAccount)
    saveToStorage()
    return { success: true, errors: {} }
  }

  const updateAccount = (id: string, formData: AccountFormData) => {
    const validation = validateAccount(formData)
    if (!validation.isValid) {
      return { success: false, errors: validation.errors }
    }

    const index = accounts.value.findIndex(account => account.id === id)
    if (index === -1) {
      return { success: false, errors: { general: 'Учетная запись не найдена' } }
    }

    accounts.value[index] = {
      id,
      labels: parseLabels(formData.labels),
      type: formData.type,
      login: formData.login.trim(),
      password: formData.type === 'Локальная' ? formData.password : null
    }

    saveToStorage()
    return { success: true, errors: {} }
  }

  const deleteAccount = (id: string) => {
    const index = accounts.value.findIndex(account => account.id === id)
    if (index !== -1) {
      accounts.value.splice(index, 1)
      saveToStorage()
    }
  }

  const getAccountById = (id: string) => {
    return accounts.value.find(account => account.id === id)
  }

  const accountsCount = computed(() => accounts.value.length)

  loadFromStorage()

  return {
    accounts,
    accountsCount,
    addAccount,
    updateAccount,
    deleteAccount,
    getAccountById,
    validateAccount
  }
})