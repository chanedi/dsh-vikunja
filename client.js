/* ===== p1-head-i18n-helpers.js ===== */
'use strict';

/*
 * dsh-vikunja — client-only personal todo panel, Vikunja-style workbench.
 *
 * Layout mirrors a Vikunja project: a left rail of lists (projects) and a
 * main area with four view modes over the same tasks — List / Gantt /
 * Table / Kanban. Labels and Trash live behind secondary rail entries.
 *
 *   - sidebar icon entry  -> root slot "sidebar.panellist" (id)
 *   - full page panel     -> root keyed slot "main" (same value as key,
 *                            registered BEFORE the panellist row — the host
 *                            hides rows whose main panel is not live yet)
 *   - data                -> IndexedDB database "dsh-vikunja", schema v2
 *
 * Host half (index.js) is intentionally empty. No network, no Host remotes.
 * Styling uses --dsw-alias-* theme tokens with hard fallbacks so a renamed
 * token degrades instead of crashing; dark mode is additionally guarded by
 * body[data-ds-dark-theme].
 */
window.__ModuleLoader__.load({
  id: '@local/dsh-vikunja',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const {
      useState,
      useEffect,
      useMemo,
      useRef,
      useCallback,
      useSyncExternalStore,
    } = React;

    const PLUGIN_ID = 'dsh-vikunja';
    const DB_NAME = 'dsh-vikunja';
    const DB_VERSION = 3;
    const NS = 'dsh-vikunja';

    const VIEWS = ['list', 'gantt', 'table', 'kanban'];
    const DEFAULT_BUCKETS = [
      { key: 'todo', sortOrder: 0 },
      { key: 'doing', sortOrder: 1 },
      { key: 'done', sortOrder: 2, doneBucket: true },
    ];

    /* ------------------------------------------------------------------ */
    /* i18n                                                                */
    /* ------------------------------------------------------------------ */
    const DICT = {
      en: {
        'app.title': 'Personal Todos',
        'app.subtitle': '{count} active · {done} done',
        'rail.labels': 'Labels',
        'rail.trash': 'Trash',
        'view.list': 'List',
        'view.gantt': 'Gantt',
        'view.table': 'Table',
        'view.kanban': 'Kanban',
        'view.switcher': 'View mode',
        'tasks.placeholder': 'Add a task and press Enter',
        'tasks.add': 'Add',
        'tasks.search': 'Search tasks',
        'tasks.allLists': 'All lists',
        'tasks.status.all': 'All',
        'tasks.status.active': 'Active',
        'tasks.status.done': 'Done',
        'tasks.filterStatus': 'Filter by status',
        'tasks.empty': 'No tasks here yet.',
        'tasks.none': 'Nothing matches the filters.',
        'tasks.noListHint': 'No list yet — create one in the left rail first.',
        'tasks.untitled': 'Untitled list',
        'task.title': 'Task title',
        'task.notes': 'Notes',
        'task.due': 'Due date',
        'task.start': 'Start date',
        'task.end': 'End date',
        'task.priority': 'Priority',
        'task.labels': 'Labels',
        'task.bucket': 'Kanban column',
        'task.save': 'Save',
        'task.cancel': 'Cancel',
        'task.edit': 'Edit',
        'task.delete': 'Delete',
        'task.confirmDelete': 'Confirm delete?',
        'task.overdue': 'Overdue',
        'task.detachedList': 'Deleted list',
        'prio.0': 'None',
        'prio.1': 'Low',
        'prio.2': 'Medium',
        'prio.3': 'High',
        'labels.add': 'Create label',
        'labels.placeholder': 'New label name',
        'labels.empty': 'No labels yet.',
        'labels.used': '{count} tasks',
        'labels.color': 'Color',
        'labels.rename': 'Rename label',
        'labels.delete': 'Delete label',
        'bucket.todo': 'To do',
        'bucket.doing': 'In progress',
        'bucket.done': 'Done',
        'bucket.add': 'Add column',
        'bucket.placeholder': 'Column name',
        'bucket.rename': 'Rename column',
        'bucket.delete': 'Delete column',
        'bucket.confirmDelete': 'Delete this column? Its cards move to the first column.',
        'bucket.unassigned': 'No column',
        'bucket.doneHint': 'Done column',
        'gantt.noDates': 'Tasks without dates',
        'gantt.today': 'Today',
        'gantt.days': '{count}d',
        'gantt.range': 'Date range',
        'table.columns': 'Columns',
        'table.col.done': 'Done',
        'table.col.title': 'Title',
        'table.col.priority': 'Priority',
        'table.col.labels': 'Labels',
        'table.col.dueDate': 'Due date',
        'table.col.startDate': 'Start',
        'table.col.endDate': 'End',
        'table.col.bucket': 'Column',
        'trash.title': 'Deleted items',
        'trash.empty': 'Trash is empty.',
        'trash.emptyAll': 'Empty trash',
        'trash.confirmEmpty': 'Permanently delete everything in trash?',
        'trash.restore': 'Restore',
        'trash.purge': 'Delete forever',
        'trash.tasks': 'Tasks',
        'trash.lists': 'Lists',
        'trash.labels': 'Trash',
        'common.yes': 'Yes',
        'common.no': 'No',
        'common.retry': 'Retry',
        'common.loading': 'Loading…',
        'common.none': '—',
        'rail.sync': 'Sync',
        'sync.title': 'External sync',
        'sync.add': 'Add source',
        'sync.edit': 'Edit source',
        'sync.empty': 'No sync source yet. Add a REST endpoint that returns JSON tasks.',
        'sync.name': 'Display name',
        'sync.url': 'Request URL (GET, JSON)',
        'sync.headers': 'HTTP headers (JSON)',
        'sync.headersHint': 'e.g. {"Authorization":"Bearer xxx"}',
        'sync.dataPath': 'Data path',
        'sync.dataPathHint': 'Dot path to the task array; empty when the response itself is the array.',
        'sync.interval': 'Sync interval',
        'sync.interval.0': 'Manual only',
        'sync.interval.5': 'Every 5 minutes',
        'sync.interval.15': 'Every 15 minutes',
        'sync.interval.30': 'Every 30 minutes',
        'sync.interval.60': 'Every hour',
        'sync.enabled': 'Enabled',
        'sync.disabled': 'Disabled',
        'sync.fields': 'Field mapping (JSON field names at the source)',
        'sync.field.externalId': 'External ID',
        'sync.field.title': 'Title',
        'sync.field.notes': 'Content',
        'sync.field.startDate': 'Start date',
        'sync.field.endDate': 'End date',
        'sync.field.status': 'Status',
        'sync.field.url': 'External link',
        'sync.statusDone': 'Done values',
        'sync.statusDoneHint': 'Comma-separated status values that count as done.',
        'sync.save': 'Save',
        'sync.cancel': 'Cancel',
        'sync.delete': 'Remove source',
        'sync.confirmDelete': 'Remove this source? Its tasks become local tasks.',
        'sync.run': 'Sync now',
        'sync.running': 'Syncing…',
        'sync.test': 'Test connection',
        'sync.testOk': 'OK — {count} records found',
        'sync.testFail': 'Test failed',
        'sync.untitledSource': 'New source',
        'sync.untitledTask': 'Untitled task',
        'sync.lastNever': 'never synced',
        'sync.lastOk': '{count} items · {time}',
        'sync.lastError': 'Last sync failed',
        'sync.openExternal': 'Open in external system',
        'sync.badHeaders': 'Headers are not valid JSON',
        'sync.notArray': 'Data path did not resolve to an array',
        'sync.timeout': 'Request timed out',
        'sync.all': 'Sync all now',
        'common.back': 'Back',
      },
      zh: {
        'app.title': '个人待办',
        'app.subtitle': '{count} 个待办 · {done} 个已完成',
        'rail.labels': '标签',
        'rail.trash': '回收站',
        'view.list': '列表',
        'view.gantt': '甘特',
        'view.table': '表格',
        'view.kanban': '看板',
        'view.switcher': '视图模式',
        'tasks.placeholder': '输入任务，回车添加',
        'tasks.add': '添加',
        'tasks.search': '搜索任务',
        'tasks.allLists': '全部清单',
        'tasks.status.all': '全部',
        'tasks.status.active': '未完成',
        'tasks.status.done': '已完成',
        'tasks.filterStatus': '按状态筛选',
        'tasks.empty': '还没有任务。',
        'tasks.none': '没有符合筛选条件的内容。',
        'tasks.noListHint': '还没有清单，先在左侧栏新建一个。',
        'tasks.untitled': '未命名清单',
        'task.title': '任务标题',
        'task.notes': '备注',
        'task.due': '截止日期',
        'task.start': '开始日期',
        'task.end': '结束日期',
        'task.priority': '优先级',
        'task.labels': '标签',
        'task.bucket': '看板列',
        'task.save': '保存',
        'task.cancel': '取消',
        'task.edit': '编辑',
        'task.delete': '删除',
        'task.confirmDelete': '确认删除？',
        'task.overdue': '已逾期',
        'task.detachedList': '已删除的清单',
        'prio.0': '无',
        'prio.1': '低',
        'prio.2': '中',
        'prio.3': '高',
        'labels.add': '新建标签',
        'labels.placeholder': '新标签名称',
        'labels.empty': '还没有标签。',
        'labels.used': '{count} 个任务',
        'labels.color': '颜色',
        'labels.rename': '重命名标签',
        'labels.delete': '删除标签',
        'bucket.todo': '待办',
        'bucket.doing': '进行中',
        'bucket.done': '已完成',
        'bucket.add': '新增列',
        'bucket.placeholder': '列名称',
        'bucket.rename': '重命名列',
        'bucket.delete': '删除列',
        'bucket.confirmDelete': '删除这一列？列内卡片会移到第一列。',
        'bucket.unassigned': '未分列',
        'bucket.doneHint': '完成列',
        'gantt.noDates': '没有日期的任务',
        'gantt.today': '今天',
        'gantt.days': '{count}天',
        'gantt.range': '时间范围',
        'table.columns': '列设置',
        'table.col.done': '完成',
        'table.col.title': '标题',
        'table.col.priority': '优先级',
        'table.col.labels': '标签',
        'table.col.dueDate': '截止',
        'table.col.startDate': '开始',
        'table.col.endDate': '结束',
        'table.col.bucket': '看板列',
        'trash.title': '已删除的内容',
        'trash.empty': '回收站是空的。',
        'trash.emptyAll': '清空回收站',
        'trash.confirmEmpty': '永久删除回收站中的全部内容？',
        'trash.restore': '还原',
        'trash.purge': '彻底删除',
        'trash.tasks': '任务',
        'trash.lists': '清单',
        'trash.labels': '标签',
        'common.yes': '是',
        'common.no': '否',
        'common.retry': '重试',
        'common.loading': '加载中…',
        'common.none': '—',
        'rail.sync': '同步',
        'sync.title': '外部同步',
        'sync.add': '添加同步源',
        'sync.edit': '编辑同步源',
        'sync.empty': '还没有同步源。添加一个返回 JSON 任务的 REST 接口。',
        'sync.name': '显示名称',
        'sync.url': '请求地址（GET，返回 JSON）',
        'sync.headers': '请求头（JSON）',
        'sync.headersHint': '例如 {"Authorization":"Bearer xxx"}',
        'sync.dataPath': '数据路径',
        'sync.dataPathHint': '任务数组的点路径；响应本身就是数组时留空。',
        'sync.interval': '同步间隔',
        'sync.interval.0': '仅手动同步',
        'sync.interval.5': '每 5 分钟',
        'sync.interval.15': '每 15 分钟',
        'sync.interval.30': '每 30 分钟',
        'sync.interval.60': '每小时',
        'sync.enabled': '启用',
        'sync.disabled': '已停用',
        'sync.fields': '字段映射（源端 JSON 字段名）',
        'sync.field.externalId': '外部 ID',
        'sync.field.title': '标题',
        'sync.field.notes': '内容',
        'sync.field.startDate': '开始时间',
        'sync.field.endDate': '结束时间',
        'sync.field.status': '状态',
        'sync.field.url': '外部链接',
        'sync.statusDone': '完成值',
        'sync.statusDoneHint': '视为已完成的状态值，用逗号分隔。',
        'sync.save': '保存',
        'sync.cancel': '取消',
        'sync.delete': '移除同步源',
        'sync.confirmDelete': '移除这个同步源？其任务会变成本地任务。',
        'sync.run': '立即同步',
        'sync.running': '同步中…',
        'sync.test': '测试连接',
        'sync.testOk': '连接正常，找到 {count} 条记录',
        'sync.testFail': '测试失败',
        'sync.untitledSource': '新同步源',
        'sync.untitledTask': '未命名任务',
        'sync.lastNever': '尚未同步',
        'sync.lastOk': '{count} 条 · {time}',
        'sync.lastError': '上次同步失败',
        'sync.openExternal': '在外部系统中打开',
        'sync.badHeaders': '请求头不是合法 JSON',
        'sync.notArray': '数据路径没有解析到数组',
        'sync.timeout': '请求超时',
        'sync.all': '全部立即同步',
        'common.back': '返回',
      },
    };

    function detectLang() {
      const lang = (typeof navigator !== 'undefined' && navigator.language) || 'en';
      return lang.toLowerCase().startsWith('zh') ? 'zh' : 'en';
    }

    const localeStore = {
      lang: detectLang(),
      listeners: new Set(),
      get() {
        return this.lang;
      },
      set(lang) {
        if (lang !== this.lang) {
          this.lang = lang;
          this.listeners.forEach((l) => l());
        }
      },
      subscribe(l) {
        this.listeners.add(l);
        return () => this.listeners.delete(l);
      },
    };

    function t(key, vars) {
      const table = DICT[localeStore.lang] || DICT.en;
      let s = Object.prototype.hasOwnProperty.call(table, key) ? table[key] : DICT.en[key] || key;
      if (vars) {
        Object.keys(vars).forEach((k) => {
          s = s.replace(new RegExp('\\{' + k + '\\}', 'g'), String(vars[k]));
        });
      }
      return s;
    }

    function useT() {
      useSyncExternalStore(
        (l) => localeStore.subscribe(l),
        () => localeStore.get(),
      );
      return t;
    }

    /* ------------------------------------------------------------------ */
    /* Small helpers                                                      */
    /* ------------------------------------------------------------------ */
    function uid() {
      if (typeof crypto !== 'undefined' && crypto.randomUUID) {
        return crypto.randomUUID();
      }
      return 'id-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
    }

    function todayStr() {
      return toDateStr(new Date());
    }

    function toDateStr(d) {
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return d.getFullYear() + '-' + m + '-' + day;
    }

    function parseDate(s) {
      if (!s) return null;
      const d = new Date(s + 'T00:00:00');
      return Number.isNaN(d.getTime()) ? null : d;
    }

    function addDays(d, n) {
      const x = new Date(d.getTime());
      x.setDate(x.getDate() + n);
      return x;
    }

    function diffDays(a, b) {
      const ms = 24 * 60 * 60 * 1000;
      const ua = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
      const ub = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
      return Math.round((ub - ua) / ms);
    }

    const LABEL_COLORS = [
      '#4176E6', '#7C5CFC', '#14B8A6', '#22C55E',
      '#F59E0B', '#EF4444', '#EC4899', '#64748B',
    ];

/* ===== p2-db-store-actions.js ===== */

    /* ------------------------------------------------------------------ */
    /* IndexedDB layer (schema v2)                                         */
    /* ------------------------------------------------------------------ */
    function idbReq(request) {
      return new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    }

    let dbPromise = null;
    function openDb() {
      if (dbPromise) return dbPromise;
      dbPromise = new Promise((resolve, reject) => {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (ev) => {
          const d = req.result;
          const tx = req.transaction;
          if (!d.objectStoreNames.contains('meta')) {
            d.createObjectStore('meta', { keyPath: 'key' });
          }
          if (!d.objectStoreNames.contains('lists')) {
            d.createObjectStore('lists', { keyPath: 'id' });
          }
          if (!d.objectStoreNames.contains('labels')) {
            d.createObjectStore('labels', { keyPath: 'id' });
          }
          if (!d.objectStoreNames.contains('tasks')) {
            d.createObjectStore('tasks', { keyPath: 'id' });
          }
          if (!d.objectStoreNames.contains('buckets')) {
            d.createObjectStore('buckets', { keyPath: 'id' });
          }
          if (!d.objectStoreNames.contains('sources')) {
            d.createObjectStore('sources', { keyPath: 'id' });
          }
          // v1 -> v2: give every existing list its three default kanban
          // columns and map old tasks onto them (done -> Done, else To do).
          // New date/bucket fields are defaulted on every legacy task.
          if (ev.oldVersion < 2) {
            const lang = localeStore.lang;
            const colTitle = (k) =>
              ({ todo: lang === 'zh' ? '待办' : 'To do',
                 doing: lang === 'zh' ? '进行中' : 'In progress',
                 done: lang === 'zh' ? '已完成' : 'Done' })[k];
            const listStore = tx.objectStore('lists');
            const taskStore = tx.objectStore('tasks');
            const bucketStore = tx.objectStore('buckets');
            const listReq = listStore.getAll();
            listReq.onsuccess = () => {
              const lists = listReq.result || [];
              const now = Date.now();
              const bucketByList = {};
              lists.forEach((list) => {
                const cols = {};
                DEFAULT_BUCKETS.forEach((def) => {
                  const b = {
                    id: uid(),
                    listId: list.id,
                    title: colTitle(def.key),
                    sortOrder: def.sortOrder,
                    doneBucket: !!def.doneBucket,
                    createdAt: now,
                    updatedAt: now,
                    deletedAt: null,
                  };
                  cols[def.key] = b.id;
                  bucketStore.put(b);
                });
                bucketByList[list.id] = cols;
              });
              const allReq = taskStore.getAll();
              allReq.onsuccess = () => {
                (allReq.result || []).forEach((task) => {
                  const upgraded = {
                    ...task,
                    bucketId: task.bucketId ?? null,
                    startDate: task.startDate ?? null,
                    endDate: task.endDate ?? null,
                  };
                  const cols = bucketByList[task.listId];
                  if (cols && upgraded.bucketId === null) {
                    upgraded.bucketId = task.done ? cols.done : cols.todo;
                  }
                  taskStore.put(upgraded);
                });
              };
            };
          }
          // v2 -> v3: external sync sources store + provenance fields so a
          // synced task remembers its origin and hyperlink back to the source.
          if (ev.oldVersion < 3) {
            if (!d.objectStoreNames.contains('sources')) {
              d.createObjectStore('sources', { keyPath: 'id' });
            }
            const t3 = tx.objectStore('tasks');
            const r3 = t3.getAll();
            r3.onsuccess = () => {
              (r3.result || []).forEach((task) => {
                t3.put({
                  ...task,
                  sourceId: task.sourceId != null ? task.sourceId : null,
                  externalId: task.externalId != null ? task.externalId : null,
                  externalUrl: task.externalUrl != null ? task.externalUrl : null,
                });
              });
            };
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => {
          // Drop the cached failure so a later call can retry (private mode,
          // quota exceeded, IDB disabled...).
          dbPromise = null;
          reject(req.error);
        };
        req.onblocked = () => {
          // Another tab holds an old-version connection; do not hang forever.
          dbPromise = null;
          reject(new Error('IndexedDB upgrade blocked by another open connection'));
        };
      });
      return dbPromise;
    }

    async function idbAll(storeName) {
      const d = await openDb();
      return idbReq(d.transaction(storeName, 'readonly').objectStore(storeName).getAll());
    }

    async function idbGet(storeName, key) {
      const d = await openDb();
      return idbReq(d.transaction(storeName, 'readonly').objectStore(storeName).get(key));
    }

    async function idbPut(storeName, value) {
      const d = await openDb();
      return idbReq(d.transaction(storeName, 'readwrite').objectStore(storeName).put(value));
    }

    async function idbDelete(storeName, key) {
      const d = await openDb();
      return idbReq(d.transaction(storeName, 'readwrite').objectStore(storeName).delete(key));
    }

    async function idbBulk(storeName, op, values) {
      if (!values || values.length === 0) return;
      const d = await openDb();
      const tx = d.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      values.forEach((v) => {
        if (op === 'put') store.put(v);
        else store.delete(v);
      });
      await new Promise((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
    }

    // Run several writes against multiple object stores inside ONE transaction
    // so cascade operations (list/label deletion, empty trash) stay atomic.
    async function idbInTransaction(storeNames, writer) {
      const d = await openDb();
      const tx = d.transaction(storeNames, 'readwrite');
      const stores = {};
      storeNames.forEach((n) => {
        stores[n] = tx.objectStore(n);
      });
      writer(stores);
      await new Promise((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
    }

    async function idbMetaGet(key) {
      const row = await idbGet('meta', key);
      return row ? row.value : undefined;
    }

    async function idbMetaSet(key, value) {
      await idbPut('meta', { key, value });
    }

    /* ------------------------------------------------------------------ */
    /* Reactive store (useSyncExternalStore)                              */
    /* ------------------------------------------------------------------ */
    const store = {
      state: { loaded: false, lists: [], labels: [], buckets: [], tasks: [], sources: [], syncingIds: [], error: null },
      listeners: new Set(),
      initing: false,
      subscribe(l) {
        this.listeners.add(l);
        return () => this.listeners.delete(l);
      },
      getSnapshot() {
        return this.state;
      },
      emit() {
        this.state = { ...this.state };
        this.listeners.forEach((l) => l());
      },
      setError(e) {
        this.state = { ...this.state, loaded: true, error: e };
        this.emit();
      },
      clearError() {
        if (!this.state.error) return;
        this.state = { ...this.state, error: null };
        this.emit();
      },
      setSyncing(id, on) {
        const set = new Set(this.state.syncingIds || []);
        if (on) set.add(id); else set.delete(id);
        this.state = { ...this.state, syncingIds: Array.from(set) };
        this.emit();
      },
      async reload() {
        try {
          const [lists, labels, buckets, tasks, sources] = await Promise.all([
            idbAll('lists'),
            idbAll('labels'),
            idbAll('buckets'),
            idbAll('tasks'),
            idbAll('sources'),
          ]);
          const sortFn = (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.createdAt - b.createdAt;
          this.state = {
            ...this.state,
            loaded: true,
            error: null,
            lists: lists.slice().sort(sortFn),
            labels: labels.slice().sort(sortFn),
            buckets: buckets.slice().sort(sortFn),
            tasks: tasks.slice().sort((a, b) => b.createdAt - a.createdAt),
            sources: sources.slice().sort(sortFn),
            syncingIds: this.state.syncingIds || [],
          };
          this.emit();
        } catch (e) {
          // Keep the panel usable: show the error state with a retry entry
          // instead of staying on the loading placeholder forever.
          this.setError(e);
        }
      },
      async init() {
        if (this.state.loaded || this.initing) return;
        this.initing = true;
        try {
          await mergeIntoSingleList();
          const seeded = await idbMetaGet('seeded');
          if (!seeded) {
            const now = Date.now();
            const lang = localeStore.lang;
            const inbox = {
              id: uid(),
              title: lang === 'zh' ? '收件箱' : 'Inbox',
              createdAt: now,
              updatedAt: now,
              deletedAt: null,
              sortOrder: 0,
            };
            const colTitle = (k) => t('bucket.' + k);
            const cols = {};
            const bucketRows = DEFAULT_BUCKETS.map((def) => {
              const b = {
                id: uid(),
                listId: inbox.id,
                title: colTitle(def.key),
                sortOrder: def.sortOrder,
                doneBucket: !!def.doneBucket,
                createdAt: now + 1,
                updatedAt: now + 1,
                deletedAt: null,
              };
              cols[def.key] = b.id;
              return b;
            });
            const welcome = {
              id: uid(),
              title: lang === 'zh'
                ? '欢迎使用个人待办，点左边的圆圈可以完成任务'
                : 'Welcome — click the circle to complete a task',
              notes: '',
              done: false,
              priority: 0,
              dueDate: null,
              startDate: null,
              endDate: null,
              listId: inbox.id,
              bucketId: cols.todo,
              labelIds: [],
              createdAt: now + 2,
              updatedAt: now + 2,
              completedAt: null,
              deletedAt: null,
              sortOrder: 0,
            };
            await idbInTransaction(['lists', 'buckets', 'tasks'], (stores) => {
              stores.lists.put(inbox);
              bucketRows.forEach((b) => stores.buckets.put(b));
              stores.tasks.put(welcome);
            });
            await idbMetaSet('seeded', true);
          }
          await this.reload();
        } catch (e) {
          this.state = { ...this.state, loaded: true, error: e };
          this.emit();
        } finally {
          this.initing = false;
        }
      },
    };

    /* ------------------------- domain operations --------------------- */
    function baseRecord() {
      const now = Date.now();
      return { createdAt: now, updatedAt: now, deletedAt: null };
    }


    async function mergeIntoSingleList() {
      // The UI no longer exposes lists. Collapse any surviving lists (from older
      // versions) into one internal primary list so every task stays visible.
      if (await idbMetaGet('listsMerged')) return;
      const allLists = (await idbAll('lists')).filter((l) => !l.deletedAt);
      if (allLists.length <= 1) {
        await idbMetaSet('listsMerged', true);
        return;
      }
      const primary = allLists
        .slice()
        .sort((a, b) => a.sortOrder - b.sortOrder || a.createdAt - b.createdAt)[0];
      const others = allLists.filter((l) => l.id !== primary.id);
      const allBuckets = await idbAll('buckets');
      const primaryBuckets = allBuckets
        .filter((b) => b.listId === primary.id && !b.deletedAt)
        .sort((a, b) => a.sortOrder - b.sortOrder);
      const fallbackBucket = primaryBuckets[0];
      const allTasks = await idbAll('tasks');
      const now = Date.now();
      await idbInTransaction(['lists', 'buckets', 'tasks'], (stores) => {
        for (const old of others) {
          const oldBuckets = allBuckets.filter((b) => b.listId === old.id && !b.deletedAt);
          for (const ob of oldBuckets) {
            const target =
              primaryBuckets.find((pb) => pb.title === ob.title) ||
              primaryBuckets.find((pb) => !!pb.doneBucket === !!ob.doneBucket) ||
              fallbackBucket;
            for (const task of allTasks) {
              if (task.listId === old.id && task.bucketId === ob.id) {
                stores.tasks.put({
                  ...task,
                  listId: primary.id,
                  bucketId: target ? target.id : null,
                  updatedAt: now,
                });
              }
            }
            stores.buckets.delete(ob.id);
          }
          // Defensive: tasks whose bucket had already vanished.
          for (const task of allTasks) {
            if (task.listId === old.id) {
              stores.tasks.put({
                ...task,
                listId: primary.id,
                bucketId: task.bucketId || (fallbackBucket ? fallbackBucket.id : null),
                updatedAt: now,
              });
            }
          }
          stores.lists.delete(old.id);
        }
      });
      await idbMetaSet('listsMerged', true);
    }

    function defaultBucketRows(listId, now) {
      return DEFAULT_BUCKETS.map((def) => ({
        id: uid(),
        listId,
        title: t('bucket.' + def.key),
        sortOrder: def.sortOrder,
        doneBucket: !!def.doneBucket,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      }));
    }

    const rawActions = {
      async createTask(input) {
        const state = store.getSnapshot();
        const listId = input.listId || (state.lists.find((l) => !l.deletedAt) || {}).id;
        if (!listId) return;
        const now = Date.now();
        let bucketId = input.bucketId || null;
        if (!bucketId) {
          const first = state.buckets
            .filter((b) => b.listId === listId && !b.deletedAt)
            .sort((a, b) => a.sortOrder - b.sortOrder)[0];
          bucketId = first ? first.id : null;
        }
        await idbPut('tasks', {
          id: uid(),
          title: input.title.trim(),
          notes: input.notes || '',
          done: false,
          priority: input.priority || 0,
          dueDate: input.dueDate || null,
          startDate: input.startDate || null,
          endDate: input.endDate || null,
          listId,
          bucketId,
          labelIds: Array.isArray(input.labelIds) ? input.labelIds : [],
          completedAt: null,
          sortOrder: 0,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
        });
        await store.reload();
      },
      async updateTask(id, patch) {
        const rec = await idbGet('tasks', id);
        if (!rec) return;
        await idbPut('tasks', { ...rec, ...patch, updatedAt: Date.now() });
        await store.reload();
      },
      async toggleTask(id) {
        const rec = await idbGet('tasks', id);
        if (!rec) return;
        const done = !rec.done;
        const patch = {
          done,
          completedAt: done ? Date.now() : null,
          updatedAt: Date.now(),
        };
        // Keep the kanban column consistent: completing moves the card into
        // the list's done bucket when one exists; re-opening moves it back.
        const state = store.getSnapshot();
        const buckets = state.buckets
          .filter((b) => b.listId === rec.listId && !b.deletedAt)
          .sort((a, b) => a.sortOrder - b.sortOrder);
        const doneBucket = buckets.find((b) => b.doneBucket);
        if (done && doneBucket) {
          patch.bucketId = doneBucket.id;
        } else if (!done && doneBucket && rec.bucketId === doneBucket.id) {
          patch.bucketId = buckets[0] ? buckets[0].id : rec.bucketId;
        }
        await idbPut('tasks', { ...rec, ...patch });
        await store.reload();
      },
      async moveTaskToBucket(taskId, bucketId) {
        const rec = await idbGet('tasks', taskId);
        if (!rec) return;
        const patch = { bucketId: bucketId || null, updatedAt: Date.now() };
        const bucket = bucketId ? await idbGet('buckets', bucketId) : null;
        if (bucket && bucket.doneBucket && !rec.done) {
          patch.done = true;
          patch.completedAt = Date.now();
        } else if (bucket && !bucket.doneBucket && rec.done) {
          patch.done = false;
          patch.completedAt = null;
        }
        await idbPut('tasks', { ...rec, ...patch });
        await store.reload();
      },
      async softDeleteTask(id) {
        await this.updateTask(id, { deletedAt: Date.now() });
      },
      async restoreTask(id) {
        const rec = await idbGet('tasks', id);
        if (!rec) return;
        const patch = { deletedAt: null };
        // if its list is also gone, reattach to the first surviving list
        if (rec.listId) {
          const list = await idbGet('lists', rec.listId);
          if (!list || list.deletedAt) {
            const fallback = (await idbAll('lists')).find((l) => !l.deletedAt);
            if (fallback) {
              patch.listId = fallback.id;
              // Re-home onto the fallback list's first surviving bucket too,
              // otherwise the restored task is invisible on the Kanban board.
              const firstBucket = (await idbAll('buckets'))
                .filter((bk) => bk.listId === fallback.id && !bk.deletedAt)
                .sort((x, y) => x.sortOrder - y.sortOrder)[0];
              patch.bucketId = firstBucket ? firstBucket.id : null;
            }
          }
        }
        await idbPut('tasks', { ...rec, ...patch, updatedAt: Date.now() });
        await store.reload();
      },
      async purgeTask(id) {
        await idbDelete('tasks', id);
        await store.reload();
      },
      async createList(title) {
        const state = store.getSnapshot();
        const now = Date.now();
        const list = {
          id: uid(),
          title: title.trim(),
          sortOrder: state.lists.length,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
        };
        const buckets = defaultBucketRows(list.id, now + 1);
        await idbInTransaction(['lists', 'buckets'], (stores) => {
          stores.lists.put(list);
          buckets.forEach((b) => stores.buckets.put(b));
        });
        await store.reload();
        return list.id;
      },
      async updateList(id, patch) {
        const rec = await idbGet('lists', id);
        if (!rec) return;
        await idbPut('lists', { ...rec, ...patch, updatedAt: Date.now() });
        await store.reload();
      },
      async softDeleteList(id) {
        const now = Date.now();
        const list = await idbGet('lists', id);
        if (!list) return;
        // take the list's active tasks into trash together, restorable separately
        const tasks = (await idbAll('tasks')).filter((x) => x.listId === id && !x.deletedAt);
        await idbInTransaction(['lists', 'tasks'], (stores) => {
          stores.lists.put({ ...list, deletedAt: now, updatedAt: now });
          tasks.forEach((x) => stores.tasks.put({ ...x, deletedAt: now, updatedAt: now }));
        });
        await store.reload();
      },
      async restoreList(id) {
        const rec = await idbGet('lists', id);
        if (!rec) return;
        await idbPut('lists', { ...rec, deletedAt: null, updatedAt: Date.now() });
        await store.reload();
      },
      async purgeList(id) {
        const now = Date.now();
        const tasks = await idbAll('tasks');
        const lists = await idbAll('lists');
        const buckets = await idbAll('buckets');
        // Re-home surviving tasks so no task keeps a dangling listId; tasks
        // already in trash are left untouched (they stay restorable). If no
        // other list survives the tasks become detached and the UI shows the
        // "deleted list" state instead of crashing.
        const fallback = lists.find((l) => l.id !== id && !l.deletedAt);
        const orphans = tasks.filter((x) => x.listId === id && !x.deletedAt);
        const fallbackBuckets = fallback
          ? buckets.filter((b) => b.listId === fallback.id && !b.deletedAt)
              .sort((a, b) => a.sortOrder - b.sortOrder)
          : [];
        const listBucketIds = new Set(buckets.filter((b) => b.listId === id).map((b) => b.id));
        await idbInTransaction(['lists', 'tasks', 'buckets'], (stores) => {
          stores.lists.delete(id);
          listBucketIds.forEach((bid) => stores.buckets.delete(bid));
          if (fallback) {
            orphans.forEach((x) =>
              stores.tasks.put({
                ...x,
                listId: fallback.id,
                bucketId: fallbackBuckets[0] ? fallbackBuckets[0].id : null,
                updatedAt: now,
              }),
            );
          } else {
            // No surviving list: soft-delete orphans so they stay reachable in
            // Trash; restoreTask re-homes them once a list exists again.
            orphans.forEach((x) =>
              stores.tasks.put({ ...x, deletedAt: now, updatedAt: now }),
            );
          }
        });
        await store.reload();
      },
      async createBucket(listId, title) {
        const state = store.getSnapshot();
        const now = Date.now();
        const order = state.buckets.filter((b) => b.listId === listId).length;
        await idbPut('buckets', {
          id: uid(),
          listId,
          title: title.trim(),
          sortOrder: order,
          doneBucket: false,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
        });
        await store.reload();
      },
      async updateBucket(id, patch) {
        const rec = await idbGet('buckets', id);
        if (!rec) return;
        await idbPut('buckets', { ...rec, ...patch, updatedAt: Date.now() });
        await store.reload();
      },
      async deleteBucket(id) {
        const state = store.getSnapshot();
        const bucket = state.buckets.find((b) => b.id === id);
        if (!bucket) return;
        const first = state.buckets
          .filter((b) => b.listId === bucket.listId && b.id !== id && !b.deletedAt)
          .sort((a, b) => a.sortOrder - b.sortOrder)[0];
        const now = Date.now();
        await idbInTransaction(['buckets', 'tasks'], (stores) => {
          stores.buckets.delete(id);
          state.tasks
            .filter((x) => x.bucketId === id && !x.deletedAt)
            .forEach((x) =>
              stores.tasks.put({
                ...x,
                bucketId: first ? first.id : null,
                updatedAt: now,
              }),
            );
        });
        await store.reload();
      },
      async createLabel(name, color) {
        const state = store.getSnapshot();
        const now = Date.now();
        await idbPut('labels', {
          id: uid(),
          name: name.trim(),
          color: color || LABEL_COLORS[0],
          sortOrder: state.labels.length,
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
        });
        await store.reload();
      },
      async updateLabel(id, patch) {
        const rec = await idbGet('labels', id);
        if (!rec) return;
        await idbPut('labels', { ...rec, ...patch, updatedAt: Date.now() });
        await store.reload();
      },
      async softDeleteLabel(id) {
        const now = Date.now();
        const label = await idbGet('labels', id);
        if (!label) return;
        const tasks = (await idbAll('tasks')).filter((x) => x.labelIds && x.labelIds.includes(id));
        await idbInTransaction(['labels', 'tasks'], (stores) => {
          stores.labels.put({ ...label, deletedAt: now, updatedAt: now });
          tasks.forEach((x) =>
            stores.tasks.put({
              ...x,
              labelIds: x.labelIds.filter((v) => v !== id),
              updatedAt: now,
            }),
          );
        });
        await store.reload();
      },
      async restoreLabel(id) {
        const rec = await idbGet('labels', id);
        if (!rec) return;
        await idbPut('labels', { ...rec, deletedAt: null, updatedAt: Date.now() });
        await store.reload();
      },
      async purgeLabel(id) {
        await idbDelete('labels', id);
        await store.reload();
      },
      async emptyTrash() {
        const state = store.getSnapshot();
        const taskIds = state.tasks.filter((x) => x.deletedAt).map((x) => x.id);
        const listIds = state.lists.filter((x) => x.deletedAt).map((x) => x.id);
        const labelIds = state.labels.filter((x) => x.deletedAt).map((x) => x.id);
        if (!taskIds.length && !listIds.length && !labelIds.length) return;
        const bucketIds = state.buckets
          .filter((b) => listIds.includes(b.listId))
          .map((b) => b.id);
        await idbInTransaction(['tasks', 'lists', 'labels', 'buckets'], (stores) => {
          taskIds.forEach((id) => stores.tasks.delete(id));
          listIds.forEach((id) => stores.lists.delete(id));
          labelIds.forEach((id) => stores.labels.delete(id));
          bucketIds.forEach((id) => stores.buckets.delete(id));
        });
        await store.reload();
      },
      async createSource(input) {
        const now = Date.now();
        const row = {
          id: uid(),
          name: (input.name || '').trim() || t('sync.untitledSource'),
          url: (input.url || '').trim(),
          method: 'GET',
          headers: input.headers || '',
          dataPath: input.dataPath || '',
          intervalMin: Number(input.intervalMin) || 0,
          enabled: input.enabled !== false,
          fieldMap: Object.assign(
            {
              externalId: 'id', title: 'title', notes: 'description',
              startDate: 'start', endDate: 'end', status: 'status', url: 'html_url',
            },
            input.fieldMap || {},
          ),
          statusDone: input.statusDone || 'done,completed,true',
          lastSyncAt: null,
          lastError: null,
          lastCount: 0,
          createdAt: now,
          updatedAt: now,
        };
        await idbPut('sources', row);
        await store.reload();
        return row.id;
      },
      async updateSource(id, patch) {
        const rec = await idbGet('sources', id);
        if (!rec) return;
        await idbPut('sources', {
          ...rec,
          ...patch,
          fieldMap: patch.fieldMap ? Object.assign({}, rec.fieldMap, patch.fieldMap) : rec.fieldMap,
          updatedAt: Date.now(),
        });
        await store.reload();
      },
      async deleteSource(id) {
        // Detach the source's tasks: they become ordinary local tasks instead
        // of being destroyed together with the connection configuration.
        const owned = (await idbAll('tasks')).filter((x) => x.sourceId === id);
        await idbInTransaction(['sources', 'tasks'], (stores) => {
          stores.sources.delete(id);
          owned.forEach((task) => {
            stores.tasks.put({
              ...task,
              sourceId: null,
              externalId: null,
              externalUrl: null,
              updatedAt: Date.now(),
            });
          });
        });
        await store.reload();
      },
      async testSource(id) {
        const src = await idbGet('sources', id);
        if (!src) return { ok: false, error: 'not found' };
        try {
          const rows = await fetchExternal(src);
          return { ok: true, count: rows.length };
        } catch (e) {
          return { ok: false, error: e && e.message ? e.message : String(e) };
        }
      },
      async syncSource(id) {
        const src = await idbGet('sources', id);
        if (!src) return { ok: false, error: 'not found' };
        store.setSyncing(id, true);
        try {
          const fetched = await fetchExternal(src);
          const state = store.getSnapshot();
          const primary = state.lists.find((l) => !l.deletedAt);
          if (!primary) throw new Error('no internal list');
          const buckets = state.buckets
            .filter((b) => b.listId === primary.id && !b.deletedAt)
            .sort((a, b) => a.sortOrder - b.sortOrder);
          const firstBucket = buckets[0] ? buckets[0].id : null;
          const doneBucket = buckets.find((b) => b.doneBucket);
          const doneBucketId = doneBucket ? doneBucket.id : null;
          const now = Date.now();
          const existing = (await idbAll('tasks')).filter(
            (x) => x.sourceId === id && !x.deletedAt,
          );
          const byExt = new Map(existing.map((x) => [String(x.externalId), x]));
          const incomingIds = new Set();
          const puts = [];
          fetched.forEach((it) => {
            incomingIds.add(it.externalId);
            const old = byExt.get(it.externalId);
            if (old) {
              let bucketId = old.bucketId;
              if (it.done && doneBucketId) bucketId = doneBucketId;
              else if (!it.done && doneBucketId && old.bucketId === doneBucketId) {
                bucketId = firstBucket;
              }
              puts.push({
                ...old,
                title: it.title || old.title,
                notes: it.notes != null ? it.notes : old.notes,
                startDate: it.startDate,
                endDate: it.endDate,
                done: !!it.done,
                completedAt: it.done ? (old.completedAt || now) : null,
                externalUrl: it.externalUrl || old.externalUrl,
                bucketId,
                updatedAt: now,
              });
            } else {
              puts.push({
                id: uid(),
                title: it.title || t('sync.untitledTask'),
                notes: it.notes || '',
                done: !!it.done,
                priority: 0,
                dueDate: null,
                startDate: it.startDate,
                endDate: it.endDate,
                listId: primary.id,
                bucketId: it.done ? (doneBucketId || firstBucket) : firstBucket,
                labelIds: [],
                completedAt: it.done ? now : null,
                sortOrder: 0,
                createdAt: now,
                updatedAt: now,
                deletedAt: null,
                sourceId: id,
                externalId: it.externalId,
                externalUrl: it.externalUrl,
              });
            }
          });
          const vanished = existing
            .filter((x) => !incomingIds.has(String(x.externalId)))
            .map((x) => x.id);
          await idbInTransaction(['tasks', 'sources'], (stores) => {
            puts.forEach((row) => stores.tasks.put(row));
            vanished.forEach((tid) => stores.tasks.delete(tid));
            stores.sources.put({
              ...src,
              lastSyncAt: now,
              lastError: null,
              lastCount: fetched.length,
              updatedAt: now,
            });
          });
          await store.reload();
          return { ok: true, count: fetched.length, removed: vanished.length };
        } catch (e) {
          const msg = e && e.message ? e.message : String(e);
          await idbPut('sources', {
            ...src,
            lastError: msg,
            lastSyncAt: Date.now(),
            updatedAt: Date.now(),
          });
          await store.reload();
          return { ok: false, error: msg };
        } finally {
          store.setSyncing(id, false);
        }
      },
      async syncAll() {
        const sources = store.getSnapshot().sources.filter((s) => s.enabled);
        const results = [];
        for (const s of sources) {
          results.push(await this.syncSource(s.id));
        }
        return results;
      },
    };


    /* ---------------- external sync engine (pull-only) --------------- */
    function getPath(obj, path) {
      if (!path) return obj;
      return String(path).split('.').reduce((cur, seg) => {
        if (cur === null || cur === undefined) return undefined;
        return cur[seg];
      }, obj);
    }
    function strOr(v) {
      return v === null || v === undefined ? '' : String(v);
    }
    function normDate(v) {
      if (v === null || v === undefined || v === '') return null;
      if (typeof v === 'number' && Number.isNaN(v)) return null;
      if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
      const d = new Date(v);
      return Number.isNaN(d.getTime()) ? null : toDateStr(d);
    }
    function evalDone(raw, tokens) {
      if (typeof raw === 'boolean') return raw;
      if (typeof raw === 'number') return raw !== 0;
      if (raw === null || raw === undefined) return false;
      return tokens.includes(String(raw).trim().toLowerCase());
    }
    async function fetchExternal(src) {
      let headers = {};
      if (src.headers && src.headers.trim()) {
        try {
          headers = JSON.parse(src.headers);
        } catch (_) {
          throw new Error(t('sync.badHeaders'));
        }
      }
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 20000);
      let res;
      try {
        res = await fetch(src.url, { method: 'GET', headers, signal: ctrl.signal });
      } catch (e) {
        clearTimeout(timer);
        throw e && e.name === 'AbortError' ? new Error(t('sync.timeout')) : e;
      }
      clearTimeout(timer);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const json = await res.json();
      const rows = src.dataPath ? getPath(json, src.dataPath) : json;
      if (!Array.isArray(rows)) throw new Error(t('sync.notArray'));
      const fm = src.fieldMap || {};
      const tokens = (src.statusDone || '')
        .split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
      const out = [];
      rows.forEach((row) => {
        const extId = fm.externalId ? getPath(row, fm.externalId) : getPath(row, 'id');
        if (extId === null || extId === undefined || extId === '') return;
        out.push({
          externalId: String(extId),
          title: fm.title ? strOr(getPath(row, fm.title)) : '',
          notes: fm.notes ? strOr(getPath(row, fm.notes)) : '',
          startDate: normDate(fm.startDate ? getPath(row, fm.startDate) : null),
          endDate: normDate(fm.endDate ? getPath(row, fm.endDate) : null),
          done: evalDone(fm.status ? getPath(row, fm.status) : null, tokens),
          externalUrl: fm.url ? strOr(getPath(row, fm.url)) : '',
        });
      });
      return out;
    }
    // Runtime timer: while DSH is open, each enabled source with an interval
    // is pulled when due. Nothing runs after the webview is closed.
    const syncEngine = {
      handle: null,
      busy: false,
      start() {
        if (this.handle) return;
        this.handle = setInterval(() => { this.tick(); }, 30000);
        this.tick();
      },
      stop() {
        if (this.handle) clearInterval(this.handle);
        this.handle = null;
      },
      async tick() {
        if (this.busy) return;
        this.busy = true;
        try {
          const sources = store.getSnapshot().sources || [];
          const now = Date.now();
          for (const s of sources) {
            if (!s.enabled || !s.intervalMin) continue;
            const due = !s.lastSyncAt || now - s.lastSyncAt >= s.intervalMin * 60000;
            if (due) await actions.syncSource(s.id);
          }
        } catch (_) {
          /* per-source errors are persisted on the source row */
        } finally {
          this.busy = false;
        }
      },
    };

    // Surface every runtime storage failure in the panel's error state
    // instead of producing unhandled promise rejections. Internal calls that
    // use `this` (e.g. softDeleteTask -> this.updateTask) still resolve onto
    // rawActions via fn.apply below.
    const actions = Object.fromEntries(
      Object.entries(rawActions).map(([key, fn]) => [
        key,
        async (...args) => {
          try {
            return await fn.apply(rawActions, args);
          } catch (e) {
            store.setError(e);
          }
        },
      ]),
    );

/* ===== p3-atoms-editor.js ===== */

    /* ------------------------------------------------------------------ */
    /* Icons (inline SVG, currentColor)                                   */
    /* ------------------------------------------------------------------ */
    function svgIcon(paths, size, extraProps) {
      return h(
        'svg',
        {
          viewBox: '0 0 24 24',
          width: size || 16,
          height: size || 16,
          fill: 'none',
          stroke: 'currentColor',
          'stroke-width': 2,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
          'aria-hidden': true,
          ...(extraProps || {}),
        },
        Array.isArray(paths)
          ? paths.map((d, i) => h('path', { key: i, d }))
          : h('path', { d: paths }),
      );
    }
    const ICONS = {
      plus: 'M12 5v14M5 12h14',
      trash: 'M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6',
      edit: 'M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z',
      restore: 'M3 12a9 9 0 1 0 3-6.7L3 8m0-5v5h5',
      search: 'M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16Zm10 2-4.35-4.35',
      calendar: 'M3 9h18M7 3v4m10-4v4M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z',
      flag: 'M4 22V4m0 0h13l-2.5 4L17 12H4',
      tag: 'M20.59 13.41 12 22l-9-9V3h10l7.59 7.59a2 2 0 0 1 0 2.82Z',
      list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
      check: 'M20 6 9 17l-5-5',
      x: 'M18 6 6 18M6 6l12 12',
      chevron: 'm6 9 6 6 6-6',
      table: 'M3 5h18v14H3zM3 10h18M3 15h18M9 5v14M15 5v14',
      kanban: 'M5 4v16M12 4v10M19 4v16',
      gantt: 'M4 6h7v3H4zM8 11h9v3H8zM5 16h12v3H5z',
      back: 'M19 12H5m6-7-7 7 7 7',
      columns: 'M4 4v16M10 4v16M16 4v16M22 4v16',
      external: 'M14 3h7v7M21 3l-9 9M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5',
      sync: 'M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6',
    };

    /* ------------------------------------------------------------------ */
    /* Sidebar icon (the shell owns row chrome/label/selected state)      */
    /* ------------------------------------------------------------------ */
    function SidebarIcon() {
      return h(
        'svg',
        {
          viewBox: '0 0 24 24',
          width: 18,
          height: 18,
          fill: 'none',
          stroke: 'currentColor',
          'stroke-width': 2,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
          'aria-hidden': true,
        },
        h('rect', { x: 3, y: 4, width: 18, height: 17, rx: 3 }),
        h('path', { d: 'M3 9h18M8 2v4m8-4v4' }),
        h('path', { d: 'm9 14 2 2 4-4' }),
      );
    }

    /* ------------------------------------------------------------------ */
    /* Small UI atoms                                                     */
    /* ------------------------------------------------------------------ */
    function IconBtn(props) {
      const { icon, label, onClick, danger, title, active } = props;
      return h(
        'button',
        {
          type: 'button',
          className:
            'dvk-icon-btn' + (danger ? ' dvk-danger' : '') + (active ? ' dvk-active' : ''),
          'aria-label': label,
          title: title || label,
          onClick: (e) => {
            e.stopPropagation();
            onClick(e);
          },
        },
        svgIcon(ICONS[icon] || icon),
      );
    }

    // Inline (non-modal) confirmation with dialog semantics, Esc handling and
    // focus management: focus moves to the affirmative action while asking and
    // is returned to the trigger when the inline dialog closes.
    function InlineConfirm(props) {
      const {
        tr,
        confirmText,
        onConfirm,
        renderTrigger,
        triggerClassName,
        triggerContent,
        busy,
      } = props;
      const [asking, setAsking] = useState(false);
      const yesRef = useRef(null);
      const triggerRef = useRef(null);
      const close = useCallback(() => setAsking(false), []);
      useEffect(() => {
        if (asking && yesRef.current) yesRef.current.focus();
      }, [asking]);
      useEffect(() => {
        if (!asking) return undefined;
        const onKey = (e) => {
          if (e.key === 'Escape') setAsking(false);
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
      }, [asking]);
      useEffect(() => {
        if (!asking && triggerRef.current) triggerRef.current.focus();
      }, [asking]);
      if (!asking) {
        if (renderTrigger) {
          return h(
            'span',
            { ref: triggerRef, className: 'dvk-inline-trigger' },
            renderTrigger(() => setAsking(true)),
          );
        }
        return h(
          'button',
          {
            ref: triggerRef,
            type: 'button',
            className: triggerClassName || 'dvk-btn dvk-btn-ghost dvk-danger',
            disabled: !!busy,
            onClick: (e) => {
              e.stopPropagation();
              setAsking(true);
            },
          },
          triggerContent,
        );
      }
      return h(
        'span',
        {
          className: 'dvk-confirm',
          role: 'dialog',
          'aria-modal': 'false',
          'aria-label': confirmText,
          onClick: (e) => e.stopPropagation(),
        },
        h('span', { className: 'dvk-confirm-text' }, confirmText),
        h(
          'button',
          {
            ref: yesRef,
            type: 'button',
            className: 'dvk-btn dvk-btn-danger',
            disabled: !!busy,
            onClick: (e) => {
              e.stopPropagation();
              Promise.resolve()
                .then(() => onConfirm())
                .then(() => setAsking(false))
                .catch(() => setAsking(false));
            },
          },
          tr('common.yes'),
        ),
        h(
          'button',
          {
            type: 'button',
            className: 'dvk-btn dvk-btn-ghost',
            onClick: (e) => {
              e.stopPropagation();
              close();
            },
          },
          tr('common.no'),
        ),
      );
    }

    function ConfirmButton(props) {
      const { t: tr, onConfirm, label } = props;
      return h(InlineConfirm, {
        tr,
        confirmText: tr('task.confirmDelete'),
        onConfirm,
        triggerClassName: 'dvk-btn dvk-btn-ghost dvk-danger',
        triggerContent: [
          svgIcon(ICONS.trash, 16, { key: 'i' }),
          h('span', { key: 'l' }, label || tr('task.delete')),
        ],
      });
    }

    function LabelChip(props) {
      const { label, onClick, active } = props;
      if (!label) return null;
      return h(
        'button',
        {
          type: 'button',
          className: 'dvk-chip' + (active ? ' dvk-chip-active' : ''),
          onClick: onClick || undefined,
          disabled: !onClick,
          title: label.name,
          style: { '--dvk-chip-color': label.color },
        },
        h('span', { className: 'dvk-chip-dot' }),
        h('span', null, label.name),
      );
    }

    /* ------------------------------------------------------------------ */
    /* Task editor (inline form, shared by every view)                    */
    /* ------------------------------------------------------------------ */
    function TaskEditor(props) {
      const {
        task,
        lists,
        labels,
        buckets,
        tr,
        onSave,
        onCancel,
      } = props;
      const [form, setForm] = useState({
        title: task.title,
        notes: task.notes || '',
        dueDate: task.dueDate || '',
        startDate: task.startDate || '',
        endDate: task.endDate || '',
        priority: task.priority || 0,
        listId: task.listId || '',
        bucketId: task.bucketId ?? null,
        labelIds: task.labelIds ? task.labelIds.slice() : [],
      });
      const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
      const submit = () => {
        if (!form.title.trim()) return;
        onSave({ ...form, bucketId: form.bucketId || null });
      };
      const titleRef = useRef(null);
      useEffect(() => {
        if (titleRef.current) titleRef.current.focus();
      }, []);

      const listBuckets = buckets
        .filter((b) => b.listId === form.listId && !b.deletedAt)
        .sort((a, b) => a.sortOrder - b.sortOrder);
      const toggleLabel = (id) =>
        set(
          'labelIds',
          form.labelIds.includes(id)
            ? form.labelIds.filter((x) => x !== id)
            : form.labelIds.concat(id),
        );

      return h(
        'div',
        { className: 'dvk-editor', onClick: (e) => e.stopPropagation() },
        h('input', {
          ref: titleRef,
          className: 'dvk-input dvk-editor-title',
          value: form.title,
          'aria-label': tr('task.title'),
          onChange: (e) => set('title', e.target.value),
          onKeyDown: (e) => {
            if (e.key === 'Enter' && form.title.trim()) submit();
            if (e.key === 'Escape') onCancel();
          },
        }),
        h('textarea', {
          className: 'dvk-input dvk-textarea',
          placeholder: tr('task.notes'),
          'aria-label': tr('task.notes'),
          value: form.notes,
          rows: 3,
          onChange: (e) => set('notes', e.target.value),
        }),
        h(
          'div',
          { className: 'dvk-editor-grid' },
          h(
            'label',
            { className: 'dvk-field' },
            h('span', null, tr('task.start')),
            h('input', {
              type: 'date',
              className: 'dvk-input',
              value: form.startDate,
              onChange: (e) => set('startDate', e.target.value || null),
            }),
          ),
          h(
            'label',
            { className: 'dvk-field' },
            h('span', null, tr('task.end')),
            h('input', {
              type: 'date',
              className: 'dvk-input',
              value: form.endDate,
              onChange: (e) => set('endDate', e.target.value || null),
            }),
          ),
          h(
            'label',
            { className: 'dvk-field' },
            h('span', null, tr('task.due')),
            h('input', {
              type: 'date',
              className: 'dvk-input',
              value: form.dueDate,
              onChange: (e) => set('dueDate', e.target.value || null),
            }),
          ),
          h(
            'label',
            { className: 'dvk-field' },
            h('span', null, tr('task.priority')),
            h(
              'select',
              {
                className: 'dvk-input',
                value: form.priority,
                onChange: (e) => set('priority', Number(e.target.value)),
              },
              [0, 1, 2, 3].map((p) =>
                h('option', { key: p, value: p }, tr('prio.' + p)),
              ),
            ),
          ),
          h(
            'label',
            { className: 'dvk-field' },
            h('span', null, tr('task.bucket')),
            h(
              'select',
              {
                className: 'dvk-input',
                value: form.bucketId,
                onChange: (e) => set('bucketId', e.target.value || null),
              },
              h('option', { value: '' }, tr('common.none')),
              listBuckets.map((b) =>
                h('option', { key: b.id, value: b.id }, b.title),
              ),
            ),
          ),
        ),
        h(
          'div',
          { className: 'dvk-editor-labels' },
          labels
            .filter((x) => !x.deletedAt)
            .map((lb) =>
              h(
                'button',
                {
                  key: lb.id,
                  type: 'button',
                  className:
                    'dvk-chip' +
                    (form.labelIds.includes(lb.id) ? ' dvk-chip-active' : ''),
                  'aria-pressed': form.labelIds.includes(lb.id),
                  style: { '--dvk-chip-color': lb.color },
                  onClick: () => toggleLabel(lb.id),
                },
                h('span', { className: 'dvk-chip-dot' }),
                h('span', null, lb.name),
              ),
            ),
        ),
        h(
          'div',
          { className: 'dvk-editor-actions' },
          h(
            'button',
            {
              type: 'button',
              className: 'dvk-btn dvk-btn-primary',
              disabled: !form.title.trim(),
              onClick: () => submit(),
            },
            tr('task.save'),
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'dvk-btn dvk-btn-ghost',
              onClick: onCancel,
            },
            tr('task.cancel'),
          ),
        ),
      );
    }

    /* ------------------------------------------------------------------ */
    /* Task row (List/Table share the checkbox + meta rendering)          */
    /* ------------------------------------------------------------------ */
    function PriorityFlag({ priority }) {
      if (!priority) return null;
      return h(
        'span',
        {
          className: 'dvk-prio dvk-prio-' + priority,
          title: t('prio.' + priority),
          'aria-label': t('prio.' + priority),
        },
        svgIcon(ICONS.flag, 13),
      );
    }

    function TaskRow(props) {
      const {
        task,
        listName,
        labels,
        tr,
        onToggle,
        onEdit,
        onDelete,
        onLabelClick,
        activeLabelId,
      } = props;
      const overdue =
        !task.done && task.dueDate && task.dueDate < todayStr();
      return h(
        'div',
        { className: 'dvk-task' + (task.done ? ' dvk-task-done' : '') },
        h('input', {
          type: 'checkbox',
          className: 'dvk-task-check',
          checked: !!task.done,
          'aria-label': task.title,
          onChange: () => onToggle(task.id),
        }),
        h(
          'div',
          { className: 'dvk-task-body' },
          h(
            'button',
            {
              type: 'button',
              className: 'dvk-task-title',
              onClick: () => onEdit(task),
            },
            task.title,
          ),
          h(
            'div',
            { className: 'dvk-task-meta' },
            listName
              ? h('span', { className: 'dvk-meta-item' }, listName)
              : null,
            task.startDate || task.endDate
              ? h(
                  'span',
                  { className: 'dvk-meta-item' },
                  svgIcon(ICONS.calendar, 12),
                  (task.startDate || '?') + ' → ' + (task.endDate || '?'),
                )
              : null,
            task.dueDate
              ? h(
                  'span',
                  {
                    className:
                      'dvk-meta-item' + (overdue ? ' dvk-overdue' : ''),
                  },
                  svgIcon(ICONS.flag, 12),
                  task.dueDate + (overdue ? ' · ' + tr('task.overdue') : ''),
                )
              : null,
            h(PriorityFlag, { priority: task.priority }),
            (task.labelIds || [])
              .map((id) => labels.find((x) => x.id === id))
              .filter(Boolean)
              .map((lb) =>
                h(LabelChip, {
                  key: lb.id,
                  label: lb,
                  active: activeLabelId === lb.id,
                  onClick: onLabelClick ? () => onLabelClick(lb.id) : null,
                }),
              ),
          ),
          task.notes
            ? h('div', { className: 'dvk-task-notes' }, task.notes)
            : null,
        ),
        h(
          'div',
          { className: 'dvk-task-actions' },
          h(ExtLink, { url: task.externalUrl, tr }),
          h(IconBtn, {
            icon: 'edit',
            label: tr('task.edit'),
            onClick: () => onEdit(task),
          }),
          h(ConfirmButton, {
            t: tr,
            onConfirm: () => onDelete(task.id),
          }),
        ),
      );
    }

/* ===== p4-views-list-table.js ===== */

    /* ------------------------------------------------------------------ */
    /* View: List                                                          */
    /* ------------------------------------------------------------------ */
    function ListView(props) {
      const {
        tasks,
        lists,
        labels,
        buckets,
        listId,
        tr,
        onSaveTask,
        onToggle,
        onDelete,
      } = props;
      const [draft, setDraft] = useState('');
      const [query, setQuery] = useState('');
      const [status, setStatus] = useState('all');
      const [labelFilter, setLabelFilter] = useState(null);
      const [editingId, setEditingId] = useState(null);
      const [submitting, setSubmitting] = useState(false);

      const listMap = useMemo(() => {
        const m = new Map();
        lists.forEach((l) => m.set(l.id, l));
        return m;
      }, [lists]);

      const visible = useMemo(() => {
        const q = query.trim().toLowerCase();
        return tasks
          .filter((x) => (listId ? x.listId === listId : true))
          .filter((x) => (status === 'active' ? !x.done : status === 'done' ? x.done : true))
          .filter((x) => (labelFilter ? (x.labelIds || []).includes(labelFilter) : true))
          .filter((x) => (q ? x.title.toLowerCase().includes(q) || (x.notes || '').toLowerCase().includes(q) : true))
          .sort((a, b) => Number(a.done) - Number(b.done) || b.createdAt - a.createdAt);
      }, [tasks, listId, query, status, labelFilter]);

      const submit = async () => {
        const title = draft.trim();
        if (!title || submitting) return;
        setSubmitting(true);
        try {
          await onSaveTask({ title, listId });
          setDraft('');
        } finally {
          setSubmitting(false);
        }
      };

      return h(
        'div',
        { className: 'dvk-list-view' },
        h(
          'div',
          { className: 'dvk-composer' },
          h('input', {
            className: 'dvk-input',
            value: draft,
            placeholder: tr('tasks.placeholder'),
            'aria-label': tr('tasks.placeholder'),
            onChange: (e) => setDraft(e.target.value),
            onKeyDown: (e) => {
              if (e.key === 'Enter') submit();
            },
          }),
          h(
            'button',
            {
              type: 'button',
              className: 'dvk-btn dvk-btn-primary',
              disabled: !draft.trim() || submitting,
              onClick: submit,
            },
            tr('tasks.add'),
          ),
        ),
        h(
          'div',
          { className: 'dvk-filters' },
          h(
            'div',
            { className: 'dvk-search' },
            svgIcon(ICONS.search, 14),
            h('input', {
              className: 'dvk-input dvk-input-plain',
              value: query,
              placeholder: tr('tasks.search'),
              'aria-label': tr('tasks.search'),
              onChange: (e) => setQuery(e.target.value),
            }),
          ),
          h(
            'div',
            { className: 'dvk-segment', role: 'group', 'aria-label': tr('tasks.filterStatus') },
            ['all', 'active', 'done'].map((s) =>
              h(
                'button',
                {
                  key: s,
                  type: 'button',
                  className: 'dvk-seg-btn' + (status === s ? ' dvk-seg-on' : ''),
                  'aria-pressed': status === s,
                  onClick: () => setStatus(s),
                },
                tr('tasks.status.' + s),
              ),
            ),
          ),
          labelFilter
            ? h(
                'button',
                {
                  type: 'button',
                  className: 'dvk-chip dvk-chip-active',
                  onClick: () => setLabelFilter(null),
                },
                h('span', { className: 'dvk-chip-dot' }),
                h('span', null, (labels.find((x) => x.id === labelFilter) || {}).name || ''),
                ' ✕',
              )
            : null,
        ),
        visible.length === 0
          ? h('div', { className: 'dvk-empty' }, query || labelFilter ? tr('tasks.none') : tr('tasks.empty'))
          : h(
              'div',
              { className: 'dvk-task-list' },
              visible.map((task) =>
                editingId === task.id
                  ? h(TaskEditor, {
                      key: 'e' + task.id,
                      task,
                      lists,
                      labels,
                      buckets,
                      tr,
                      onSave: async (form) => {
                        await onSaveTask({ ...form, id: task.id });
                        setEditingId(null);
                      },
                      onCancel: () => setEditingId(null),
                    })
                  : h(TaskRow, {
                      key: task.id,
                      task,
                      listName: listId ? null : (listMap.get(task.listId) || {}).title,
                      labels,
                      tr,
                      onToggle,
                      onEdit: () => setEditingId(task.id),
                      onDelete,
                      onLabelClick: (id) => setLabelFilter(id),
                      activeLabelId: labelFilter,
                    }),
              ),
            ),
      );
    }

    /* ------------------------------------------------------------------ */
    /* View: Table                                                         */
    /* ------------------------------------------------------------------ */
    const TABLE_COLUMNS = [
      { key: 'done', labelKey: 'table.col.done', defaultOn: true },
      { key: 'title', labelKey: 'table.col.title', defaultOn: true },
      { key: 'priority', labelKey: 'table.col.priority', defaultOn: true },
      { key: 'labels', labelKey: 'table.col.labels', defaultOn: true },
      { key: 'startDate', labelKey: 'table.col.startDate', defaultOn: false },
      { key: 'endDate', labelKey: 'table.col.endDate', defaultOn: false },
      { key: 'dueDate', labelKey: 'table.col.dueDate', defaultOn: true },
      { key: 'bucket', labelKey: 'table.col.bucket', defaultOn: false },
    ];

    function TableView(props) {
      const {
        tasks,
        labels,
        buckets,
        listId,
        tr,
        onToggle,
        onSaveTask,
        onDelete,
      } = props;
      const [columns, setColumns] = useState(() =>
        Object.fromEntries(TABLE_COLUMNS.map((c) => [c.key, c.defaultOn])),
      );
      const [menuOpen, setMenuOpen] = useState(false);
      const [editingId, setEditingId] = useState(null);
      const menuRef = useRef(null);
      useEffect(() => {
        if (!menuOpen) return undefined;
        const onDoc = (e) => {
          if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
        };
        document.addEventListener('mousedown', onDoc);
        return () => document.removeEventListener('mousedown', onDoc);
      }, [menuOpen]);

      const bucketMap = useMemo(() => {
        const m = new Map();
        buckets.forEach((b) => m.set(b.id, b));
        return m;
      }, [buckets]);
      const labelMap = useMemo(() => {
        const m = new Map();
        labels.forEach((l) => m.set(l.id, l));
        return m;
      }, [labels]);

      const rows = tasks
        .filter((x) => (listId ? x.listId === listId : true))
        .sort((a, b) => Number(a.done) - Number(b.done) || b.createdAt - a.createdAt);
      const activeCols = TABLE_COLUMNS.filter((c) => columns[c.key]);

      return h(
        'div',
        { className: 'dvk-table-view' },
        h(
          'div',
          { className: 'dvk-table-toolbar', ref: menuRef },
          h(
            'button',
            {
              type: 'button',
              className: 'dvk-btn dvk-btn-ghost',
              'aria-expanded': menuOpen,
              onClick: () => setMenuOpen((v) => !v),
            },
            svgIcon(ICONS.table, 14),
            ' ' + tr('table.columns'),
          ),
          menuOpen
            ? h(
                'div',
                { className: 'dvk-pop', role: 'menu' },
                TABLE_COLUMNS.map((c) =>
                  h(
                    'label',
                    { key: c.key, className: 'dvk-pop-item', role: 'menuitemcheckbox' },
                    h('input', {
                      type: 'checkbox',
                      checked: columns[c.key],
                      onChange: (e) =>
                        setColumns((prev) => ({ ...prev, [c.key]: e.target.checked })),
                    }),
                    h('span', null, tr(c.labelKey)),
                  ),
                ),
              )
            : null,
        ),
        h(
          'div',
          { className: 'dvk-table-scroll' },
          h(
            'table',
            { className: 'dvk-table' },
            h(
              'thead',
              null,
              h(
                'tr',
                null,
                activeCols.map((c) =>
                  h('th', { key: c.key, scope: 'col' }, tr(c.labelKey)),
                ),
              ),
            ),
            h(
              'tbody',
              null,
              rows.length === 0
                ? h(
                    'tr',
                    null,
                    h('td', { colSpan: activeCols.length, className: 'dvk-empty' }, tr('tasks.empty')),
                  )
                : rows.map((task) =>
                    editingId === task.id
                      ? h('tr', { key: 'e' + task.id, className: 'dvk-table-edit-row' },
                          h('td', { colSpan: activeCols.length },
                            h(TaskEditor, {
                              task,
                              lists: props.lists,
                              labels,
                              buckets,
                              tr,
                              onSave: async (form) => {
                                await onSaveTask({ ...form, id: task.id });
                                setEditingId(null);
                              },
                              onCancel: () => setEditingId(null),
                            }),
                          ),
                        )
                      : h(
                          'tr',
                          {
                            key: task.id,
                            className: task.done ? 'dvk-row-done' : '',
                            onDoubleClick: () => setEditingId(task.id),
                          },
                          activeCols.map((c) => {
                            if (c.key === 'done') {
                              return h(
                                'td',
                                { key: c.key },
                                h('input', {
                                  type: 'checkbox',
                                  checked: !!task.done,
                                  'aria-label': task.title,
                                  onChange: () => onToggle(task.id),
                                }),
                              );
                            }
                            if (c.key === 'title') {
                              return h(
                                'td',
                                { key: c.key },
                                h(
                                  'span',
                                  { className: 'dvk-table-title' },
                                  h(
                                    'button',
                                    {
                                      type: 'button',
                                      className: 'dvk-link-btn',
                                      onClick: () => setEditingId(task.id),
                                    },
                                    task.title,
                                  ),
                                  h(ExtLink, { url: task.externalUrl, tr }),
                                ),
                              );
                            }
                            if (c.key === 'priority') {
                              return h(
                                'td',
                                { key: c.key },
                                task.priority ? tr('prio.' + task.priority) : tr('common.none'),
                              );
                            }
                            if (c.key === 'labels') {
                              return h(
                                'td',
                                { key: c.key },
                                (task.labelIds || [])
                                  .map((id) => labelMap.get(id))
                                  .filter(Boolean)
                                  .map((lb) =>
                                    h(LabelChip, { key: lb.id, label: lb }),
                                  ),
                              );
                            }
                            if (c.key === 'bucket') {
                              const b = bucketMap.get(task.bucketId);
                              return h('td', { key: c.key }, b ? b.title : tr('common.none'));
                            }
                            return h(
                              'td',
                              { key: c.key },
                              task[c.key] || tr('common.none'),
                            );
                          }),
                        ),
                  ),
            ),
          ),
        ),
      );
    }

/* ===== p5-views-kanban-gantt.js ===== */

    /* ------------------------------------------------------------------ */
    /* View: Kanban (custom columns, native HTML5 drag & drop)             */
    /* ------------------------------------------------------------------ */
    function KanbanCard(props) {
      const { task, labels, tr, onToggle, onEdit, onDelete, onDragStart, onDragEnd } = props;
      return h(
        'div',
        {
          className: 'dvk-kcard' + (task.done ? ' dvk-kcard-done' : ''),
          draggable: true,
          onDragStart: (e) => {
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', task.id);
            onDragStart(task.id);
          },
          onDragEnd,
        },
        h(
          'div',
          { className: 'dvk-kcard-head' },
          h('input', {
            type: 'checkbox',
            checked: !!task.done,
            'aria-label': task.title,
            onChange: () => onToggle(task.id),
          }),
          h(
            'button',
            { type: 'button', className: 'dvk-kcard-title', onClick: () => onEdit(task) },
            task.title,
          ),
        ),
        (task.labelIds || []).length
          ? h(
              'div',
              { className: 'dvk-kcard-labels' },
              task.labelIds
                .map((id) => labels.find((x) => x.id === id))
                .filter(Boolean)
                .map((lb) => h(LabelChip, { key: lb.id, label: lb })),
            )
          : null,
        task.dueDate
          ? h(
              'div',
              {
                className:
                  'dvk-kcard-due' +
                  (!task.done && task.dueDate < todayStr() ? ' dvk-overdue' : ''),
              },
              svgIcon(ICONS.calendar, 12),
              task.dueDate,
            )
          : null,
        h(
          'div',
          { className: 'dvk-kcard-actions' },
          h(ExtLink, { url: task.externalUrl, tr }),
          h(IconBtn, { icon: 'edit', label: tr('task.edit'), onClick: () => onEdit(task) }),
          h(ConfirmButton, { t: tr, onConfirm: () => onDelete(task.id) }),
        ),
      );
    }

    function KanbanColumn(props) {
      const {
        bucket,
        tasks,
        labels,
        tr,
        draggingId,
        onDrop,
        onToggle,
        onEdit,
        onDelete,
        onRename,
        onDeleteBucket,
        onAddTask,
        locked,
      } = props;
      const [over, setOver] = useState(false);
      const [editing, setEditing] = useState(false);
      const [name, setName] = useState(bucket.title);
      const [adding, setAdding] = useState(false);
      const [draft, setDraft] = useState('');
      const inputRef = useRef(null);
      useEffect(() => {
        if (editing && inputRef.current) inputRef.current.focus();
      }, [editing]);

      return h(
        'div',
        {
          className: 'dvk-kcol' + (over ? ' dvk-kcol-over' : ''),
          onDragOver: (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            if (!over) setOver(true);
          },
          onDragLeave: (e) => {
            if (e.currentTarget.contains(e.relatedTarget)) return;
            setOver(false);
          },
          onDrop: (e) => {
            e.preventDefault();
            setOver(false);
            const id = e.dataTransfer.getData('text/plain') || draggingId;
            if (id) onDrop(id, bucket.id);
          },
        },
        h(
          'div',
          { className: 'dvk-kcol-head' },
          editing
            ? h('input', {
                ref: inputRef,
                className: 'dvk-input dvk-input-sm',
                value: name,
                'aria-label': tr('bucket.rename'),
                onChange: (e) => setName(e.target.value),
                onKeyDown: (e) => {
                  if (e.key === 'Enter' && name.trim()) {
                    onRename(bucket.id, name.trim());
                    setEditing(false);
                  }
                  if (e.key === 'Escape') {
                    setName(bucket.title);
                    setEditing(false);
                  }
                },
                onBlur: () => {
                  if (name.trim() && name !== bucket.title) onRename(bucket.id, name.trim());
                  setEditing(false);
                },
              })
            : h(
                'span',
                {
                  className: 'dvk-kcol-title',
                  title: bucket.doneBucket ? tr('bucket.doneHint') : bucket.title,
                  onDoubleClick: locked ? undefined : () => setEditing(true),
                },
                bucket.doneBucket
                  ? svgIcon(ICONS.check, 13, { style: { marginRight: 4 } })
                  : null,
                bucket.title,
                h('span', { className: 'dvk-kcol-count' }, String(tasks.length)),
              ),
          locked
            ? null
            : h(
                'div',
                { className: 'dvk-kcol-head-actions' },
                h(IconBtn, {
                  icon: 'edit',
                  label: tr('bucket.rename'),
                  onClick: () => {
                    setName(bucket.title);
                    setEditing(true);
                  },
                }),
                h(InlineConfirm, {
                  tr,
                  confirmText: tr('bucket.confirmDelete'),
                  onConfirm: () => onDeleteBucket(bucket.id),
                  triggerClassName: 'dvk-icon-btn dvk-danger',
                  triggerContent: svgIcon(ICONS.trash, 15),
                }),
              ),
        ),
        h(
          'div',
          { className: 'dvk-kcol-body' },
          tasks.map((task) =>
            h(KanbanCard, {
              key: task.id,
              task,
              labels,
              tr,
              onToggle,
              onEdit,
              onDelete,
              onDragStart: props.onDragStart,
              onDragEnd: props.onDragEnd,
            }),
          ),
          adding && !locked
            ? h(
                'div',
                { className: 'dvk-kcard dvk-kcard-new' },
                h('input', {
                  className: 'dvk-input dvk-input-sm',
                  value: draft,
                  autoFocus: true,
                  placeholder: tr('tasks.placeholder'),
                  'aria-label': tr('tasks.placeholder'),
                  onChange: (e) => setDraft(e.target.value),
                  onKeyDown: (e) => {
                    if (e.key === 'Enter' && draft.trim()) {
                      onAddTask(bucket.id, draft.trim());
                      setDraft('');
                      setAdding(false);
                    }
                    if (e.key === 'Escape') {
                      setDraft('');
                      setAdding(false);
                    }
                  },
                  onBlur: () => {
                    if (draft.trim()) onAddTask(bucket.id, draft.trim());
                    setDraft('');
                    setAdding(false);
                  },
                }),
              )
            : locked
              ? null
              : h(
                'button',
                {
                  type: 'button',
                  className: 'dvk-btn dvk-btn-ghost dvk-kcol-add',
                  onClick: () => setAdding(true),
                },
                svgIcon(ICONS.plus, 14),
                ' ' + tr('tasks.add'),
              ),
        ),
      );
    }

    function KanbanView(props) {
      const {
        tasks,
        labels,
        buckets,
        listId,
        tr,
        onToggle,
        onEdit,
        onDelete,
        onMove,
        onRenameBucket,
        onDeleteBucket,
        onAddBucket,
        onAddTask,
      } = props;
      const [draggingId, setDraggingId] = useState(null);
      const [newCol, setNewCol] = useState('');
      const cols = buckets
        .filter((b) => b.listId === listId && !b.deletedAt)
        .sort((a, b) => a.sortOrder - b.sortOrder);
      const listTasks = tasks.filter((x) => x.listId === listId && !x.deletedAt);
      const colIds = new Set(cols.map((c) => c.id));
      const unassigned = listTasks.filter((x) => !colIds.has(x.bucketId));
      const displayCols = unassigned.length
        ? cols.concat([
            { id: null, title: tr('bucket.unassigned'), locked: true, sortOrder: Number.MAX_SAFE_INTEGER },
          ])
        : cols;

      const submitCol = () => {
        const title = newCol.trim();
        if (!title) return;
        onAddBucket(listId, title);
        setNewCol('');
      };

      return h(
        'div',
        { className: 'dvk-kanban-view' },
        h(
          'div',
          { className: 'dvk-kanban-cols' },
          displayCols.map((bucket) =>
            h(KanbanColumn, {
              key: bucket.id === null ? 'dvk-unassigned' : bucket.id,
              bucket,
              locked: !!bucket.locked,
              tasks:
                bucket.id === null
                  ? unassigned
                  : listTasks.filter((x) => x.bucketId === bucket.id),
              labels,
              tr,
              draggingId,
              onDrop: onMove,
              onToggle,
              onEdit,
              onDelete,
              onRename: onRenameBucket,
              onDeleteBucket,
              onAddTask: (bucketId, title) =>
                onAddTask({ title, listId, bucketId }),
              onDragStart: setDraggingId,
              onDragEnd: () => setDraggingId(null),
            }),
          ),
          h(
            'div',
            { className: 'dvk-kcol dvk-kcol-new' },
            h('input', {
              className: 'dvk-input dvk-input-sm',
              value: newCol,
              placeholder: tr('bucket.placeholder'),
              'aria-label': tr('bucket.add'),
              onChange: (e) => setNewCol(e.target.value),
              onKeyDown: (e) => {
                if (e.key === 'Enter') submitCol();
              },
            }),
            h(
              'button',
              {
                type: 'button',
                className: 'dvk-btn dvk-btn-ghost',
                disabled: !newCol.trim(),
                onClick: submitCol,
              },
              svgIcon(ICONS.plus, 14),
              ' ' + tr('bucket.add'),
            ),
          ),
        ),
      );
    }

    /* ------------------------------------------------------------------ */
    /* View: Gantt (day-column timeline, no external deps)                 */
    /* ------------------------------------------------------------------ */
    const GANTT_DAY_WIDTH = 36;

    function GanttView(props) {
      const {
        tasks,
        labels,
        listId,
        tr,
        onToggle,
        onEdit,
        onDelete,
      } = props;
      const [rangeDays, setRangeDays] = useState(30);
      const listTasks = tasks.filter((x) => x.listId === listId && !x.deletedAt);

      const { start, dated, undated } = useMemo(() => {
        const today = parseDate(todayStr());
        const withDates = listTasks.filter((x) => x.startDate || x.endDate || x.dueDate);
        const undatedTasks = listTasks.filter((x) => !(x.startDate || x.endDate || x.dueDate));
        let min = today;
        withDates.forEach((x) => {
          const s = parseDate(x.startDate || x.endDate || x.dueDate);
          if (s && s < min) min = s;
        });
        return { start: min, dated: withDates, undated: undatedTasks };
      }, [listTasks]);

      const days = useMemo(() => {
        const arr = [];
        for (let i = 0; i < rangeDays; i += 1) arr.push(addDays(start, i));
        return arr;
      }, [start, rangeDays]);
      const todayOffset = diffDays(start, parseDate(todayStr()));
      const monthMarks = useMemo(() => {
        const marks = [];
        let lastMonth = -1;
        days.forEach((d, i) => {
          if (d.getMonth() !== lastMonth) {
            marks.push({ index: i, label: d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') });
            lastMonth = d.getMonth();
          }
        });
        return marks;
      }, [days]);

      const barFor = (task) => {
        const s = parseDate(task.startDate || task.endDate || task.dueDate);
        const e = parseDate(task.endDate || task.dueDate || task.startDate);
        const offset = diffDays(start, s);
        const span = Math.max(1, diffDays(s, e) + 1);
        return { offset, span };
      };

      return h(
        'div',
        { className: 'dvk-gantt-view' },
        h(
          'div',
          { className: 'dvk-gantt-toolbar' },
          h(
            'label',
            { className: 'dvk-field dvk-field-inline' },
            h('span', null, tr('gantt.range')),
            h(
              'select',
              {
                className: 'dvk-input dvk-input-sm',
                value: rangeDays,
                onChange: (e) => setRangeDays(Number(e.target.value)),
              },
              [14, 30, 60, 90].map((n) => h('option', { key: n, value: n }, String(n))),
            ),
          ),
        ),
        h('div', { className: 'dvk-gantt-scroll' },
          h(
            'div',
            {
              className: 'dvk-gantt-grid',
              style: { width: String(220 + days.length * GANTT_DAY_WIDTH) + 'px' },
            },
            h(
              'div',
              { className: 'dvk-gantt-header' },
              h('div', { className: 'dvk-gantt-label-col' }),
              h(
                'div',
                {
                  className: 'dvk-gantt-timeline',
                  style: { width: String(days.length * GANTT_DAY_WIDTH) + 'px' },
                },
                h(
                  'div',
                  { className: 'dvk-gantt-months' },
                  monthMarks.map((m) =>
                    h(
                      'span',
                      {
                        key: m.index,
                        className: 'dvk-gantt-month',
                        style: { left: String(m.index * GANTT_DAY_WIDTH) + 'px' },
                      },
                      m.label,
                    ),
                  ),
                ),
                h(
                  'div',
                  { className: 'dvk-gantt-days' },
                  days.map((d, i) =>
                    h(
                      'div',
                      {
                        key: i,
                        className:
                          'dvk-gantt-day-head' +
                          (d.getDay() === 0 || d.getDay() === 6 ? ' dvk-weekend' : '') +
                          (i === todayOffset ? ' dvk-today-col' : ''),
                        style: { width: String(GANTT_DAY_WIDTH) + 'px' },
                      },
                      String(d.getDate()),
                    ),
                  ),
                ),
              ),
            ),
            dated.length === 0
              ? h('div', { className: 'dvk-empty dvk-gantt-empty' }, tr('tasks.empty'))
              : dated.map((task) => {
                  const { offset, span } = barFor(task);
                  if (offset + span <= 0 || offset >= days.length) return null;
                  const clipOffset = Math.max(0, offset);
                  const clipSpan = Math.min(span, days.length - clipOffset);
                  return h(
                    'div',
                    { key: task.id, className: 'dvk-gantt-row' },
                    h(
                      'div',
                      { className: 'dvk-gantt-label-col' },
                      h(
                        'button',
                        {
                          type: 'button',
                          className:
                            'dvk-link-btn dvk-gantt-row-title' +
                            (task.done ? ' dvk-line-through' : ''),
                          onClick: () => onEdit(task),
                        },
                        task.title,
                      ),
                      h(ExtLink, { url: task.externalUrl, tr }),
                    ),
                    h(
                      'div',
                      {
                        className: 'dvk-gantt-track',
                        style: { width: String(days.length * GANTT_DAY_WIDTH) + 'px' },
                      },
                      todayOffset >= 0 && todayOffset < days.length
                        ? h('div', {
                            className: 'dvk-gantt-today',
                            style: { left: String(todayOffset * GANTT_DAY_WIDTH) + 'px' },
                          })
                        : null,
                      h('button', {
                        type: 'button',
                        className:
                          'dvk-gantt-bar dvk-prio-bg-' + (task.priority || 0) +
                          (task.done ? ' dvk-gantt-bar-done' : ''),
                        style: {
                          left: String(clipOffset * GANTT_DAY_WIDTH + 2) + 'px',
                          width: String(clipSpan * GANTT_DAY_WIDTH - 4) + 'px',
                        },
                        title: task.title + ' (' + tr('gantt.days', { count: span }) + ')',
                        'aria-label': task.title,
                        onClick: () => onEdit(task),
                      }),
                    ),
                  );
                }),
          ),
        ),
        undated.length
          ? h(
              'div',
              { className: 'dvk-gantt-nodates' },
              h('div', { className: 'dvk-gantt-nodates-title' }, tr('gantt.noDates')),
              h(
                'div',
                { className: 'dvk-task-list' },
                undated.map((task) =>
                  h(TaskRow, {
                    key: task.id,
                    task,
                    labels,
                    tr,
                    onToggle,
                    onEdit,
                    onDelete,
                  }),
                ),
              ),
            )
          : null,
      );
    }

/* ===== p6-panel-shell.js ===== */

    /* ------------------------------------------------------------------ */
    /* Left rail: lists + secondary entries (Labels / Trash)               */
    /* ------------------------------------------------------------------ */
    /* ------------------------------------------------------------------ */
    /* Labels management screen                                            */
    /* ------------------------------------------------------------------ */
    function LabelsScreen(props) {
      const { labels, tasks, tr, onBack, onCreate, onRename, onDelete } = props;
      const [name, setName] = useState('');
      const [color, setColor] = useState(LABEL_COLORS[0]);
      const [editingId, setEditingId] = useState(null);
      const [editName, setEditName] = useState('');
      const [editColor, setEditColor] = useState(LABEL_COLORS[0]);
      const alive = labels.filter((x) => !x.deletedAt);
      const usage = useMemo(() => {
        const m = new Map();
        tasks.forEach((x) => {
          if (x.deletedAt || !x.labelIds) return;
          x.labelIds.forEach((id) => m.set(id, (m.get(id) || 0) + 1));
        });
        return m;
      }, [tasks]);

      const submit = async () => {
        const n = name.trim();
        if (!n) return;
        setName('');
        await onCreate(n, color);
      };

      return h(
        'div',
        { className: 'dvk-screen' },
        h(
          'div',
          { className: 'dvk-screen-head' },
          h(
            'button',
            { type: 'button', className: 'dvk-btn dvk-btn-ghost', onClick: onBack },
            svgIcon(ICONS.back, 14),
            ' ' + tr('common.back'),
          ),
          h('h2', { className: 'dvk-screen-title' }, tr('rail.labels')),
        ),
        alive.length === 0
          ? h('div', { className: 'dvk-empty' }, tr('labels.empty'))
          : h(
              'div',
              { className: 'dvk-label-list' },
              alive.map((lb) =>
                editingId === lb.id
                  ? h(
                      'div',
                      { key: lb.id, className: 'dvk-label-row dvk-label-row-edit' },
                      h('input', {
                        className: 'dvk-input dvk-input-sm',
                        value: editName,
                        autoFocus: true,
                        'aria-label': tr('labels.rename'),
                        onChange: (e) => setEditName(e.target.value),
                        onKeyDown: (e) => {
                          if (e.key === 'Enter' && editName.trim()) {
                            onRename(lb.id, { name: editName.trim(), color: editColor });
                            setEditingId(null);
                          }
                          if (e.key === 'Escape') setEditingId(null);
                        },
                      }),
                      h(
                        'div',
                        { className: 'dvk-swatches', role: 'group', 'aria-label': tr('labels.color') },
                        LABEL_COLORS.map((c) =>
                          h('button', {
                            key: c,
                            type: 'button',
                            className:
                              'dvk-swatch' + (editColor === c ? ' dvk-swatch-on' : ''),
                            style: { background: c },
                            'aria-label': tr('labels.color') + ' ' + c,
                            'aria-pressed': editColor === c,
                            onClick: () => setEditColor(c),
                          }),
                        ),
                      ),
                      h(
                        'span',
                        { className: 'dvk-row-actions' },
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'dvk-btn dvk-btn-primary dvk-btn-sm',
                            disabled: !editName.trim(),
                            onClick: () => {
                              onRename(lb.id, { name: editName.trim(), color: editColor });
                              setEditingId(null);
                            },
                          },
                          tr('task.save'),
                        ),
                        h(
                          'button',
                          {
                            type: 'button',
                            className: 'dvk-btn dvk-btn-ghost dvk-btn-sm',
                            onClick: () => setEditingId(null),
                          },
                          tr('task.cancel'),
                        ),
                      ),
                    )
                  : h(
                      'div',
                      { key: lb.id, className: 'dvk-label-row' },
                      h('span', {
                        className: 'dvk-label-dot',
                        style: { background: lb.color },
                        'aria-hidden': true,
                      }),
                      h('span', { className: 'dvk-label-name' }, lb.name),
                      h(
                        'span',
                        { className: 'dvk-label-count' },
                        tr('labels.used', { count: usage.get(lb.id) || 0 }),
                      ),
                      h(
                        'span',
                        { className: 'dvk-row-actions' },
                        h(IconBtn, {
                          icon: 'edit',
                          label: tr('labels.rename'),
                          onClick: () => {
                            setEditName(lb.name);
                            setEditColor(lb.color || LABEL_COLORS[0]);
                            setEditingId(lb.id);
                          },
                        }),
                        h(InlineConfirm, {
                          tr,
                          confirmText: tr('labels.delete') + '?',
                          onConfirm: () => onDelete(lb.id),
                          triggerClassName: 'dvk-icon-btn dvk-danger',
                          triggerContent: svgIcon(ICONS.trash, 15),
                        }),
                      ),
                    ),
              ),
            ),
        h(
          'div',
          { className: 'dvk-label-composer' },
          h('input', {
            className: 'dvk-input dvk-input-sm',
            value: name,
            placeholder: tr('labels.placeholder'),
            'aria-label': tr('labels.add'),
            onChange: (e) => setName(e.target.value),
            onKeyDown: (e) => {
              if (e.key === 'Enter') submit();
            },
          }),
          h(
            'div',
            { className: 'dvk-swatches', role: 'group', 'aria-label': tr('labels.color') },
            LABEL_COLORS.map((c) =>
              h('button', {
                key: c,
                type: 'button',
                className: 'dvk-swatch' + (color === c ? ' dvk-swatch-on' : ''),
                style: { background: c },
                'aria-label': tr('labels.color') + ' ' + c,
                'aria-pressed': color === c,
                onClick: () => setColor(c),
              }),
            ),
          ),
          h(
            'button',
            {
              type: 'button',
              className: 'dvk-btn dvk-btn-primary dvk-btn-sm',
              disabled: !name.trim(),
              onClick: submit,
            },
            svgIcon(ICONS.plus, 14),
            ' ' + tr('labels.add'),
          ),
        ),
      );
    }

    /* ------------------------------------------------------------------ */
    /* Trash screen                                                        */
    /* ------------------------------------------------------------------ */
    function TrashScreen(props) {
      const {
        tasks,
        labels,
        tr,
        onBack,
        onRestoreTask,
        onPurgeTask,
        onRestoreLabel,
        onPurgeLabel,
        onEmpty,
      } = props;
      const deadTasks = tasks.filter((x) => x.deletedAt);
      const deadLabels = labels.filter((x) => x.deletedAt);
      const total = deadTasks.length + deadLabels.length;

      const section = (title, rows) =>
        h('div', { className: 'dvk-trash-section', key: title },
          h('div', { className: 'dvk-trash-section-title' }, title),
          rows.length === 0
            ? h('div', { className: 'dvk-empty dvk-empty-sm' }, tr('common.none'))
            : rows.map((row) =>
                h('div', { key: row.kind + row.rec.id, className: 'dvk-trash-row' },
                  h('span', { className: 'dvk-trash-row-title' }, row.rec.title || row.rec.name),
                  h('span', { className: 'dvk-row-actions' },
                    h(
                      'button',
                      { type: 'button', className: 'dvk-btn dvk-btn-ghost dvk-btn-sm', onClick: row.restore },
                      svgIcon(ICONS.restore, 14),
                      ' ' + tr('trash.restore'),
                    ),
                    h(InlineConfirm, {
                      tr,
                      confirmText: tr('trash.purge') + '?',
                      onConfirm: row.purge,
                      triggerClassName: 'dvk-btn dvk-btn-ghost dvk-btn-sm dvk-danger',
                      triggerContent: [svgIcon(ICONS.trash, 14, { key: 'i' }), ' ' + tr('trash.purge')],
                    }),
                  ),
                ),
              ),
        );

      return h(
        'div',
        { className: 'dvk-screen' },
        h(
          'div',
          { className: 'dvk-screen-head' },
          h(
            'button',
            { type: 'button', className: 'dvk-btn dvk-btn-ghost', onClick: onBack },
            svgIcon(ICONS.back, 14),
            ' ' + tr('common.back'),
          ),
          h('h2', { className: 'dvk-screen-title' }, tr('trash.title')),
          total
            ? h(InlineConfirm, {
                tr,
                confirmText: tr('trash.confirmEmpty'),
                onConfirm: onEmpty,
                triggerClassName: 'dvk-btn dvk-btn-danger dvk-btn-sm dvk-screen-action',
                triggerContent: [svgIcon(ICONS.trash, 14, { key: 'i' }), ' ' + tr('trash.emptyAll')],
              })
            : null,
        ),
        total === 0
          ? h('div', { className: 'dvk-empty' }, tr('trash.empty'))
          : h(
              'div',
              { className: 'dvk-trash-body' },
              section(tr('trash.tasks'), deadTasks.map((rec) => ({
                kind: 't', rec,
                restore: () => onRestoreTask(rec.id),
                purge: () => onPurgeTask(rec.id),
              }))),
              section(tr('trash.labels'), deadLabels.map((rec) => ({
                kind: 'b', rec,
                restore: () => onRestoreLabel(rec.id),
                purge: () => onPurgeLabel(rec.id),
              }))),
            ),
      );
    }

    /* ------------------------------------------------------------------ */
    /* Panel workbench (registered into the root "main" keyed slot)        */
    /* ------------------------------------------------------------------ */

    function ExtLink(props) {
      const { url, tr } = props;
      if (!url) return null;
      return h(
        'a',
        {
          className: 'dvk-ext-link',
          href: url,
          target: '_blank',
          rel: 'noopener noreferrer',
          title: tr('sync.openExternal'),
          'aria-label': tr('sync.openExternal'),
          onClick: (e) => e.stopPropagation(),
        },
        svgIcon(ICONS.external, 13),
      );
    }

    function SourceEditor(props) {
      const { tr, initial, onSave, onCancel } = props;
      const blank = {
        name: '', url: '', headers: '', dataPath: '', intervalMin: 15,
        enabled: true, statusDone: 'done,completed,true',
        fieldMap: {
          externalId: 'id', title: 'title', notes: 'description',
          startDate: 'start', endDate: 'end', status: 'status', url: 'html_url',
        },
      };
      const [form, setForm] = useState(initial || blank);
      const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
      const setMap = (k, v) =>
        setForm((f) => ({ ...f, fieldMap: Object.assign({}, f.fieldMap, { [k]: v }) }));
      const fieldDefs = [
        ['externalId', 'sync.field.externalId'],
        ['title', 'sync.field.title'],
        ['notes', 'sync.field.notes'],
        ['startDate', 'sync.field.startDate'],
        ['endDate', 'sync.field.endDate'],
        ['status', 'sync.field.status'],
        ['url', 'sync.field.url'],
      ];
      return h(
        'div',
        { className: 'dvk-sync-form' },
        h(
          'label',
          { className: 'dvk-field' },
          h('span', null, tr('sync.name')),
          h('input', {
            className: 'dvk-input',
            value: form.name,
            autoFocus: true,
            onChange: (e) => set('name', e.target.value),
          }),
        ),
        h(
          'label',
          { className: 'dvk-field' },
          h('span', null, tr('sync.url')),
          h('input', {
            className: 'dvk-input',
            type: 'url',
            placeholder: 'https://example.com/api/tasks',
            value: form.url,
            onChange: (e) => set('url', e.target.value),
          }),
        ),
        h(
          'label',
          { className: 'dvk-field' },
          h('span', null, tr('sync.headers')),
          h('textarea', {
            className: 'dvk-input dvk-textarea',
            rows: 2,
            placeholder: tr('sync.headersHint'),
            value: form.headers,
            onChange: (e) => set('headers', e.target.value),
          }),
        ),
        h(
          'label',
          { className: 'dvk-field' },
          h('span', null, tr('sync.dataPath')),
          h('input', {
            className: 'dvk-input',
            placeholder: tr('sync.dataPathHint'),
            value: form.dataPath,
            onChange: (e) => set('dataPath', e.target.value),
          }),
        ),
        h('div', { className: 'dvk-field-row' },
          h(
            'label',
            { className: 'dvk-field' },
            h('span', null, tr('sync.interval')),
            h(
              'select',
              {
                className: 'dvk-input',
                value: form.intervalMin,
                onChange: (e) => set('intervalMin', Number(e.target.value)),
              },
              [0, 5, 15, 30, 60].map((m) =>
                h('option', { key: m, value: m }, tr('sync.interval.' + m))),
            ),
          ),
          h(
            'label',
            { className: 'dvk-field dvk-check-row' },
            h('input', {
              type: 'checkbox',
              checked: !!form.enabled,
              onChange: (e) => set('enabled', e.target.checked),
            }),
            h('span', null, tr('sync.enabled')),
          ),
        ),
        h('div', { className: 'dvk-field' },
          h('span', null, tr('sync.fields')),
          h(
            'div',
            { className: 'dvk-fieldmap' },
            fieldDefs.map(([k, labelKey]) =>
              h(
                'label',
                { key: k, className: 'dvk-field' },
                h('span', null, tr(labelKey)),
                h('input', {
                  className: 'dvk-input dvk-input-sm',
                  value: form.fieldMap[k] || '',
                  onChange: (e) => setMap(k, e.target.value),
                }),
              ),
            ),
          ),
        ),
        h(
          'label',
          { className: 'dvk-field' },
          h('span', null, tr('sync.statusDone')),
          h('input', {
            className: 'dvk-input',
            value: form.statusDone,
            onChange: (e) => set('statusDone', e.target.value),
          }),
          h('span', { className: 'dvk-field-hint' }, tr('sync.statusDoneHint')),
        ),
        h(
          'div',
          { className: 'dvk-form-actions' },
          h(
            'button',
            {
              type: 'button',
              className: 'dvk-btn dvk-btn-primary',
              disabled: !form.url.trim(),
              onClick: () => onSave(form),
            },
            tr('sync.save'),
          ),
          h(
            'button',
            { type: 'button', className: 'dvk-btn dvk-btn-ghost', onClick: onCancel },
            tr('sync.cancel'),
          ),
        ),
      );
    }

    function SourcesScreen(props) {
      const {
        sources, syncingIds, tr, onBack, onCreate, onUpdate,
        onDelete, onRun, onTest,
      } = props;
      const [editing, setEditing] = useState(null); // null | 'new' | source row
      const [testMsg, setTestMsg] = useState(null);
      if (editing) {
        return h(
          'div',
          { className: 'dvk-screen' },
          h(
            'div',
            { className: 'dvk-screen-head' },
            h(
              'button',
              { type: 'button', className: 'dvk-btn dvk-btn-ghost', onClick: () => setEditing(null) },
              svgIcon(ICONS.back, 14),
              ' ' + tr('common.back'),
            ),
            h('h2', { className: 'dvk-screen-title' },
              editing === 'new' ? tr('sync.add') : tr('sync.edit')),
          ),
          h(SourceEditor, {
            tr,
            initial: editing === 'new' ? null : editing,
            onCancel: () => setEditing(null),
            onSave: async (form) => {
              if (editing === 'new') await onCreate(form);
              else await onUpdate(editing.id, form);
              setEditing(null);
            },
          }),
        );
      }
      return h(
        'div',
        { className: 'dvk-screen' },
        h(
          'div',
          { className: 'dvk-screen-head' },
          h(
            'button',
            { type: 'button', className: 'dvk-btn dvk-btn-ghost', onClick: onBack },
            svgIcon(ICONS.back, 14),
            ' ' + tr('common.back'),
          ),
          h('h2', { className: 'dvk-screen-title' }, tr('sync.title')),
          h(
            'button',
            {
              type: 'button',
              className: 'dvk-btn dvk-btn-ghost dvk-btn-sm',
              disabled: !sources.some((s) => s.enabled),
              onClick: () => actions.syncAll(),
            },
            svgIcon(ICONS.sync, 14),
            ' ' + tr('sync.all'),
          ),
        ),
        sources.length === 0
          ? h('div', { className: 'dvk-empty' }, tr('sync.empty'))
          : h(
              'div',
              { className: 'dvk-source-list' },
              sources.map((s) => {
                const running = syncingIds.includes(s.id);
                let host = '';
                try { host = new URL(s.url).host; } catch (_) { host = s.url; }
                return h(
                  'div',
                  { key: s.id, className: 'dvk-source-card' },
                  h(
                    'div',
                    { className: 'dvk-source-head' },
                    h(
                      'div',
                      { className: 'dvk-source-name' },
                      s.name,
                      s.enabled ? null : h('span', { className: 'dvk-source-off' }, tr('sync.disabled')),
                    ),
                    h(
                      'div',
                      { className: 'dvk-source-actions' },
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'dvk-btn dvk-btn-primary dvk-btn-sm',
                          disabled: running,
                          onClick: async () => {
                            setTestMsg(null);
                            const r = await onRun(s.id);
                            if (r && r.ok === false) setTestMsg([s.id, r.error]);
                          },
                        },
                        svgIcon(ICONS.sync, 13),
                        ' ' + (running ? tr('sync.running') : tr('sync.run')),
                      ),
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'dvk-btn dvk-btn-ghost dvk-btn-sm',
                          onClick: async () => {
                            const r = await onTest(s.id);
                            setTestMsg([s.id, r.ok ? tr('sync.testOk', { count: r.count }) : r.error]);
                          },
                        },
                        tr('sync.test'),
                      ),
                      h(
                        'button',
                        {
                          type: 'button',
                          className: 'dvk-btn dvk-btn-ghost dvk-btn-sm',
                          onClick: () => setEditing(s),
                        },
                        svgIcon(ICONS.edit, 13),
                      ),
                      h(InlineConfirm, {
                        tr,
                        confirmText: tr('common.yes'),
                        onConfirm: () => onDelete(s.id),
                        renderTrigger: true,
                        triggerClassName: 'dvk-btn dvk-btn-ghost dvk-btn-sm dvk-danger',
                        triggerContent: svgIcon(ICONS.trash, 13),
                      }),
                    ),
                  ),
                  h('div', { className: 'dvk-source-meta' }, host),
                  h(
                    'div',
                    { className: 'dvk-source-meta' },
                    tr('sync.interval') + ': ' + tr('sync.interval.' + s.intervalMin),
                  ),
                  s.lastError
                    ? h(
                        'div',
                        { className: 'dvk-source-err', role: 'alert' },
                        tr('sync.lastError') + ': ' + s.lastError,
                      )
                    : h(
                        'div',
                        { className: 'dvk-source-ok' },
                        s.lastSyncAt
                          ? tr('sync.lastOk', {
                              count: s.lastCount || 0,
                              time: new Date(s.lastSyncAt).toLocaleString(),
                            })
                          : tr('sync.lastNever'),
                      ),
                  testMsg && testMsg[0] === s.id
                    ? h(
                        'div',
                        { className: s.lastError ? 'dvk-source-err' : 'dvk-source-ok' },
                        testMsg[1],
                      )
                    : null,
                );
              }),
            ),
        h(
          'div',
          { className: 'dvk-form-actions' },
          h(
            'button',
            {
              type: 'button',
              className: 'dvk-btn dvk-btn-primary',
              onClick: () => setEditing('new'),
            },
            svgIcon(ICONS.plus, 14),
            ' ' + tr('sync.add'),
          ),
        ),
      );
    }

    function Panel() {
      const tr = useT();
      const state = useSyncExternalStore(
        (l) => store.subscribe(l),
        () => store.getSnapshot(),
      );
      const [screen, setScreen] = useState('workbench'); // workbench | labels | trash
      const [view, setView] = useState('list');          // list | gantt | table | kanban
      const [editorTask, setEditorTask] = useState(null);

      useEffect(() => {
        let alive = true;
        store.init().then(() => {
          if (alive) syncEngine.start();
        });
        return () => {
          alive = false;
          syncEngine.stop();
        };
      }, []);

      // Esc closes the floating editor; focus is handled inside TaskEditor.
      useEffect(() => {
        if (!editorTask) return undefined;
        const onKey = (e) => {
          if (e.key === 'Escape') setEditorTask(null);
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
      }, [editorTask]);

      const { lists, labels, buckets, tasks, sources, syncingIds, loaded, error } = state;
      const aliveLists = lists.filter((l) => !l.deletedAt);

      // Lists are an internal implementation detail now: there is exactly one
      // primary list and every view shows the whole task collection.
      const primaryList = aliveLists[0] || null;
      const listId = primaryList ? primaryList.id : null;

      const listTasks = tasks.filter((x) => !x.deletedAt && x.listId === listId);
      const activeCount = listTasks.filter((x) => !x.done).length;
      const doneCount = listTasks.filter((x) => x.done).length;
      const trashCount =
        tasks.filter((x) => x.deletedAt).length +
        labels.filter((x) => x.deletedAt).length;

      const handleSaveTask = async (input) => {
        if (input.id) {
          const { id, ...patch } = input;
          await actions.updateTask(id, patch);
        } else {
          await actions.createTask(input);
        }
      };

      const sharedViewProps = {
        tasks: listTasks,
        lists,
        labels: labels.filter((x) => !x.deletedAt),
        buckets,
        listId,
        tr,
        onSaveTask: handleSaveTask,
        onToggle: actions.toggleTask,
        onDelete: actions.softDeleteTask,
      };

      const renderView = () => {
        if (view === 'gantt') {
          return h(GanttView, {
            tasks: listTasks,
            labels: sharedViewProps.labels,
            listId,
            tr,
            onToggle: actions.toggleTask,
            onEdit: (task) => setEditorTask(task),
            onDelete: actions.softDeleteTask,
          });
        }
        if (view === 'table') {
          return h(TableView, sharedViewProps);
        }
        if (view === 'kanban') {
          return h(KanbanView, {
            tasks: listTasks,
            labels: sharedViewProps.labels,
            buckets,
            listId,
            tr,
            onToggle: actions.toggleTask,
            onEdit: (task) => setEditorTask(task),
            onDelete: actions.softDeleteTask,
            onMove: actions.moveTaskToBucket,
            onRenameBucket: (id, title) => actions.updateBucket(id, { title }),
            onDeleteBucket: actions.deleteBucket,
            onAddBucket: actions.createBucket,
            onAddTask: (input) => actions.createTask(input),
          });
        }
        return h(ListView, sharedViewProps);
      };

      return h(
        'div',
        { className: 'dvk-root' },
        h(
          'div',
          { className: 'dvk-shell' },
          h(
            'main',
            { className: 'dvk-main', role: 'main' },
            error
              ? h(
                  'div',
                  { className: 'dvk-error', role: 'alert' },
                  h('p', null, String(error && error.message ? error.message : error)),
                  h(
                    'button',
                    {
                      type: 'button',
                      className: 'dvk-btn dvk-btn-primary',
                      onClick: () => store.reload(),
                    },
                    svgIcon(ICONS.restore, 14),
                    ' ' + tr('common.retry'),
                  ),
                )
              : !loaded
                ? h('div', { className: 'dvk-loading' }, tr('common.loading'))
                : screen === 'sources'
                  ? h(SourcesScreen, {
                      sources,
                      syncingIds,
                      tr,
                      onBack: () => setScreen('workbench'),
                      onCreate: actions.createSource,
                      onUpdate: actions.updateSource,
                      onDelete: actions.deleteSource,
                      onRun: actions.syncSource,
                      onTest: actions.testSource,
                    })
                  : screen === 'labels'
                  ? h(LabelsScreen, {
                      labels,
                      tasks,
                      tr,
                      onBack: () => setScreen('workbench'),
                      onCreate: actions.createLabel,
                      onRename: (id, patch) => actions.updateLabel(id, patch),
                      onDelete: actions.softDeleteLabel,
                    })
                  : screen === 'trash'
                    ? h(TrashScreen, {
                        tasks,
                        labels,
                        tr,
                        onBack: () => setScreen('workbench'),
                        onRestoreTask: actions.restoreTask,
                        onPurgeTask: actions.purgeTask,
                        onRestoreLabel: actions.restoreLabel,
                        onPurgeLabel: actions.purgeLabel,
                        onEmpty: actions.emptyTrash,
                      })
                    : h(
                        'div',
                        { className: 'dvk-workbench' },
                        h(
                          'header',
                          { className: 'dvk-wb-head' },
                          h(
                            'div',
                            { className: 'dvk-wb-title-wrap' },
                            h('h1', { className: 'dvk-wb-title' }, tr('app.title')),
                            h(
                              'span',
                              { className: 'dvk-wb-stats' },
                              tr('app.subtitle', { count: activeCount, done: doneCount }),
                            ),
                          ),
                          h(
                            'div',
                            { className: 'dvk-head-nav' },
                            h(
                              'button',
                              {
                                type: 'button',
                                className: 'dvk-btn dvk-btn-ghost dvk-btn-sm',
                                onClick: () => setScreen('sources'),
                              },
                              svgIcon(ICONS.sync, 14),
                              ' ' + tr('rail.sync'),
                              sources.some((s) => s.lastError)
                                ? h('span', {
                                    className: 'dvk-sync-dot',
                                    'aria-label': tr('sync.lastError'),
                                  })
                                : null,
                            ),
                            h(
                              'button',
                              {
                                type: 'button',
                                className: 'dvk-btn dvk-btn-ghost dvk-btn-sm',
                                onClick: () => setScreen('labels'),
                              },
                              svgIcon(ICONS.tag, 14),
                              ' ' + tr('rail.labels'),
                            ),
                            h(
                              'button',
                              {
                                type: 'button',
                                className: 'dvk-btn dvk-btn-ghost dvk-btn-sm',
                                onClick: () => setScreen('trash'),
                              },
                              svgIcon(ICONS.trash, 14),
                              ' ' + tr('rail.trash'),
                              trashCount
                                ? h('span', { className: 'dvk-badge' }, String(trashCount))
                                : null,
                            ),
                          ),
                          h(
                            'div',
                            {
                              className: 'dvk-view-switch',
                              role: 'tablist',
                              'aria-label': tr('view.switcher'),
                            },
                            VIEWS.map((v, i) => {
                              const selected = view === v;
                              return h(
                                'button',
                                {
                                  key: v,
                                  type: 'button',
                                  role: 'tab',
                                  id: 'dvk-view-tab-' + v,
                                  'aria-selected': selected,
                                  'aria-controls': 'dvk-view-panel',
                                  tabIndex: selected ? 0 : -1,
                                  className:
                                    'dvk-view-btn' + (selected ? ' dvk-view-on' : ''),
                                  onClick: () => setView(v),
                                  onKeyDown: (e) => {
                                    if (
                                      e.key === 'ArrowRight' ||
                                      e.key === 'ArrowLeft' ||
                                      e.key === 'Home' ||
                                      e.key === 'End'
                                    ) {
                                      e.preventDefault();
                                      const next =
                                        e.key === 'Home' ? 0
                                        : e.key === 'End' ? VIEWS.length - 1
                                        : e.key === 'ArrowRight' ? (i + 1) % VIEWS.length
                                        : (i - 1 + VIEWS.length) % VIEWS.length;
                                      setView(VIEWS[next]);
                                      const el = document.getElementById('dvk-view-tab-' + VIEWS[next]);
                                      if (el) el.focus();
                                    }
                                  },
                                },
                                svgIcon(ICONS[v === 'list' ? 'list' : v], 14),
                                ' ' + tr('view.' + v),
                              );
                            }),
                          ),
                        ),
                        h(
                          'div',
                          {
                            id: 'dvk-view-panel',
                            className: 'dvk-wb-body',
                            role: 'tabpanel',
                            'aria-labelledby': 'dvk-view-tab-' + view,
                          },
                          renderView(),
                        ),
                      ),
          ),
        ),
        // Floating editor used by views without inline editing (Kanban/Gantt)
        editorTask
          ? h(
              'div',
              {
                className: 'dvk-modal-backdrop',
                onClick: () => setEditorTask(null),
              },
              h(
                'div',
                {
                  className: 'dvk-modal',
                  role: 'dialog',
                  'aria-modal': 'true',
                  'aria-label': tr('task.edit'),
                  onClick: (e) => e.stopPropagation(),
                },
                h(TaskEditor, {
                  task: editorTask,
                  lists,
                  labels: labels.filter((x) => !x.deletedAt),
                  buckets,
                  tr,
                  onSave: async (form) => {
                    await handleSaveTask({ ...form, id: editorTask.id });
                    setEditorTask(null);
                  },
                  onCancel: () => setEditorTask(null),
                }),
              ),
            )
          : null,
      );
    }

/* ===== p7-styles.js ===== */

    /* ------------------------------------------------------------------ */
    /* Stylesheet (theme tokens with hard fallbacks; dark via body attr)   */
    /* ------------------------------------------------------------------ */
    const CSS = `
.dvk-root {
  --dvk-bg: var(--dsw-alias-bg-body, #f5f6f8);
  --dvk-panel: var(--dsw-alias-card-fill, #ffffff);
  --dvk-panel-2: var(--dsw-alias-card-fill-hover, #f3f5f9);
  --dvk-border: var(--dsw-alias-border, #e2e6ee);
  --dvk-border-strong: var(--dsw-alias-border-selected, #c6cfdd);
  --dvk-text: var(--dsw-alias-text-primary, #1c2433);
  --dvk-text-2: var(--dsw-alias-text-secondary, #5b6678);
  --dvk-text-3: var(--dsw-alias-text-tertiary, #8a94a6);
  --dvk-primary: var(--dsw-alias-state-business-primary, #4176e6);
  --dvk-primary-soft: var(--dsw-alias-state-business-primary-soft, #e4edfd);
  --dvk-danger: var(--dsw-alias-state-danger-primary, #d94841);
  --dvk-danger-soft: var(--dsw-alias-state-danger-soft, #fdeceb);
  --dvk-done: var(--dsw-alias-state-done-primary, #7c5cfc);
  --dvk-shadow: var(--dsw-alias-elevation-2, 0 4px 16px rgba(20, 28, 45, 0.12));
  --dvk-radius: 10px;
  --dvk-radius-sm: 7px;
  --dvk-hairline: var(--dsh-hairline-width, 1px);
  color: var(--dvk-text);
  font-size: 14px;
  line-height: 1.5;
  height: 100%;
  box-sizing: border-box;
}
body[data-ds-dark-theme] .dvk-root {
  --dvk-bg: #161a22;
  --dvk-panel: #1e2430;
  --dvk-panel-2: #262d3b;
  --dvk-border: #313a4b;
  --dvk-border-strong: #46516a;
  --dvk-text: #e6eaf2;
  --dvk-text-2: #aab4c5;
  --dvk-text-3: #78839a;
  --dvk-primary: #7aaaff;
  --dvk-primary-soft: #22304a;
  --dvk-danger: #ff8a82;
  --dvk-danger-soft: #42262a;
  --dvk-done: #a78bfa;
  --dvk-shadow: 0 4px 16px rgba(0, 0, 0, 0.4);
}
.dvk-root *, .dvk-root *::before, .dvk-root *::after { box-sizing: border-box; }
.dvk-root button { font-family: inherit; }
.dvk-shell {
  display: flex;
  height: 100%;
  min-height: 0;
  background: var(--dvk-bg);
  padding-top: calc(var(--dsh-frame-top-clearance, 0px) + 12px);
}

/* ---------------- badge (header nav) ---------------- */
.dvk-badge {
  margin-left: auto;
  background: var(--dvk-danger-soft);
  color: var(--dvk-danger);
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;
  padding: 0 7px;
  line-height: 17px;
}

/* ---------------- main / workbench ---------------- */
.dvk-main { flex: 1; min-width: 0; min-height: 0; overflow: hidden; display: flex; flex-direction: column; }
.dvk-workbench { display: flex; flex-direction: column; height: 100%; min-height: 0; }
.dvk-wb-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 20px 12px;
  border-bottom: var(--dvk-hairline) solid var(--dvk-border);
  flex-wrap: wrap;
}
.dvk-wb-title-wrap { min-width: 0; }
.dvk-wb-title { margin: 0; font-size: 18px; font-weight: 650; }
.dvk-wb-stats { color: var(--dvk-text-3); font-size: 12px; }
.dvk-wb-body { flex: 1; min-height: 0; overflow: auto; padding: 16px 20px 24px; }

/* view switcher */
.dvk-view-switch {
  display: inline-flex;
  background: var(--dvk-panel-2);
  border: var(--dvk-hairline) solid var(--dvk-border);
  border-radius: var(--dvk-radius);
  padding: 3px;
  gap: 2px;
}
.dvk-view-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  border: 0;
  background: none;
  color: var(--dvk-text-2);
  padding: 6px 12px;
  border-radius: var(--dvk-radius-sm);
  cursor: pointer;
  font-size: 13px;
  white-space: nowrap;
}
.dvk-view-btn:hover { color: var(--dvk-text); }
.dvk-view-btn.dvk-view-on { background: var(--dvk-panel); color: var(--dvk-primary); box-shadow: var(--dvk-shadow); font-weight: 600; }

/* ---------------- generic controls ---------------- */
.dvk-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  border: var(--dvk-hairline) solid var(--dvk-border);
  background: var(--dvk-panel);
  color: var(--dvk-text);
  border-radius: var(--dvk-radius-sm);
  padding: 7px 13px;
  font-size: 13px;
  cursor: pointer;
  white-space: nowrap;
}
.dvk-btn:hover { background: var(--dvk-panel-2); }
.dvk-btn:disabled { opacity: .5; cursor: default; }
.dvk-btn-primary { background: var(--dvk-primary); border-color: var(--dvk-primary); color: #fff; }
.dvk-btn-primary:hover { background: var(--dvk-primary); filter: brightness(1.06); }
.dvk-btn-ghost { background: transparent; border-color: transparent; color: var(--dvk-text-2); }
.dvk-btn-ghost:hover { background: var(--dvk-panel-2); color: var(--dvk-text); }
.dvk-btn-danger { background: var(--dvk-danger); border-color: var(--dvk-danger); color: #fff; }
.dvk-btn-danger:hover { filter: brightness(1.05); }
.dvk-btn-sm { padding: 4px 9px; font-size: 12px; }
.dvk-danger { color: var(--dvk-danger); }
.dvk-link-btn {
  background: none;
  border: 0;
  padding: 0;
  color: var(--dvk-text);
  cursor: pointer;
  font: inherit;
  text-align: left;
}
.dvk-link-btn:hover { color: var(--dvk-primary); text-decoration: underline; }
.dvk-line-through { text-decoration: line-through; color: var(--dvk-text-3); }

.dvk-input {
  width: 100%;
  border: var(--dvk-hairline) solid var(--dvk-border-strong);
  background: var(--dvk-panel);
  color: var(--dvk-text);
  border-radius: var(--dvk-radius-sm);
  padding: 8px 10px;
  font-size: 13px;
  outline: none;
}
.dvk-input:focus-visible {
  border-color: var(--dvk-primary);
  box-shadow: 0 0 0 var(--dsw-focus-ring-width, 2px) var(--dsw-focus-ring-color, var(--dvk-primary));
}
.dvk-input-sm { padding: 5px 8px; font-size: 12.5px; }
.dvk-input-plain { border-color: transparent; background: transparent; }
.dvk-input-plain:focus-visible { border-color: var(--dvk-border-strong); background: var(--dvk-panel); }
.dvk-textarea { resize: vertical; min-height: 64px; font-family: inherit; }

.dvk-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: 0;
  border-radius: var(--dvk-radius-sm);
  background: none;
  color: var(--dvk-text-3);
  cursor: pointer;
}
.dvk-icon-btn:hover { background: var(--dvk-panel-2); color: var(--dvk-text); }
.dvk-icon-btn.dvk-danger:hover { background: var(--dvk-danger-soft); color: var(--dvk-danger); }
.dvk-icon-btn.dvk-active { color: var(--dvk-primary); }

/* confirm inline */
.dvk-inline-trigger { display: inline-flex; align-items: center; gap: 4px; }

.dvk-confirm { display: inline-flex; align-items: center; gap: 6px; }
.dvk-confirm-text { font-size: 12px; color: var(--dvk-danger); }

/* chips */
.dvk-chip {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  border: var(--dvk-hairline) solid var(--dvk-border);
  background: var(--dvk-panel);
  color: var(--dvk-text-2);
  border-radius: 999px;
  padding: 2px 9px;
  font-size: 12px;
  cursor: default;
}
button.dvk-chip { cursor: pointer; }
button.dvk-chip:hover { border-color: var(--dvk-chip-color, var(--dvk-primary)); }
.dvk-chip-active {
  border-color: var(--dvk-chip-color, var(--dvk-primary));
  background: color-mix(in srgb, var(--dvk-chip-color, var(--dvk-primary)) 14%, transparent);
  color: var(--dvk-text);
}
.dvk-chip-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--dvk-chip-color, var(--dvk-primary)); }

/* ---------------- list view ---------------- */
.dvk-list-view { display: flex; flex-direction: column; gap: 12px; }
.dvk-composer { display: flex; gap: 8px; }
.dvk-filters { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.dvk-search { position: relative; display: flex; align-items: center; flex: 1; min-width: 180px; color: var(--dvk-text-3); }
.dvk-search svg { position: absolute; left: 9px; pointer-events: none; }
.dvk-search .dvk-input { padding-left: 30px; }
.dvk-segment { display: inline-flex; background: var(--dvk-panel-2); border-radius: var(--dvk-radius-sm); padding: 2px; gap: 2px; }
.dvk-seg-btn { border: 0; background: none; color: var(--dvk-text-2); padding: 4px 10px; border-radius: 6px; cursor: pointer; font-size: 12.5px; }
.dvk-seg-btn.dvk-seg-on { background: var(--dvk-panel); color: var(--dvk-primary); font-weight: 600; box-shadow: var(--dvk-shadow); }
.dvk-empty { color: var(--dvk-text-3); text-align: center; padding: 36px 12px; font-size: 13px; }
.dvk-empty-sm { padding: 12px; }
.dvk-task-list { display: flex; flex-direction: column; gap: 6px; }
.dvk-task {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  background: var(--dvk-panel);
  border: var(--dvk-hairline) solid var(--dvk-border);
  border-radius: var(--dvk-radius);
  padding: 10px 12px;
}
.dvk-task:hover { border-color: var(--dvk-border-strong); }
.dvk-task-check { margin-top: 4px; width: 16px; height: 16px; accent-color: var(--dvk-done); cursor: pointer; }
.dvk-task-body { flex: 1; min-width: 0; }
.dvk-task-title { background: none; border: 0; padding: 0; font: inherit; color: var(--dvk-text); cursor: pointer; text-align: left; }
.dvk-task-title:hover { color: var(--dvk-primary); }
.dvk-task-done .dvk-task-title { text-decoration: line-through; color: var(--dvk-text-3); }
.dvk-task-meta { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; margin-top: 4px; color: var(--dvk-text-3); font-size: 12px; }
.dvk-meta-item { display: inline-flex; align-items: center; gap: 3px; }
.dvk-overdue { color: var(--dvk-danger); font-weight: 600; }
.dvk-task-notes { margin-top: 6px; color: var(--dvk-text-2); font-size: 12.5px; white-space: pre-wrap; }
.dvk-task-actions { display: flex; gap: 2px; opacity: 0; transition: opacity .15s; }
.dvk-task:hover .dvk-task-actions { opacity: 1; }
.dvk-prio { display: inline-flex; }
.dvk-prio-1 { color: #64748b; }
.dvk-prio-2 { color: #d97706; }
.dvk-prio-3 { color: var(--dvk-danger); }

/* ---------------- editor ---------------- */
.dvk-editor {
  display: flex;
  flex-direction: column;
  gap: 10px;
  background: var(--dvk-panel);
  border: var(--dvk-hairline) solid var(--dvk-border-strong);
  border-radius: var(--dvk-radius);
  padding: 14px;
}
.dvk-editor-title { font-size: 15px; font-weight: 600; }
.dvk-editor-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; }
.dvk-field { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--dvk-text-2); }
.dvk-field-inline { flex-direction: row; align-items: center; gap: 8px; }
.dvk-editor-labels { display: flex; flex-wrap: wrap; gap: 6px; }
.dvk-editor-actions { display: flex; gap: 8px; }

/* ---------------- table ---------------- */
.dvk-table-view { display: flex; flex-direction: column; gap: 10px; }
.dvk-table-toolbar { position: relative; align-self: flex-start; }
.dvk-pop {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  z-index: 20;
  background: var(--dvk-panel);
  border: var(--dvk-hairline) solid var(--dvk-border);
  border-radius: var(--dvk-radius);
  box-shadow: var(--dvk-shadow);
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 160px;
}
.dvk-pop-item { display: flex; align-items: center; gap: 8px; padding: 5px 7px; border-radius: 6px; font-size: 13px; cursor: pointer; }
.dvk-pop-item:hover { background: var(--dvk-panel-2); }
.dvk-table-scroll { overflow: auto; border: var(--dvk-hairline) solid var(--dvk-border); border-radius: var(--dvk-radius); }
.dvk-table { border-collapse: collapse; width: 100%; font-size: 13px; background: var(--dvk-panel); }
.dvk-table th, .dvk-table td { text-align: left; padding: 9px 12px; border-bottom: var(--dvk-hairline) solid var(--dvk-border); white-space: nowrap; }
.dvk-table th { position: sticky; top: 0; background: var(--dvk-panel-2); color: var(--dvk-text-2); font-weight: 600; z-index: 1; }
.dvk-table tbody tr:hover { background: var(--dvk-panel-2); }
.dvk-row-done { color: var(--dvk-text-3); }
.dvk-table-edit-row td { background: var(--dvk-primary-soft); white-space: normal; }

/* ---------------- kanban ---------------- */
.dvk-kanban-view { height: 100%; }
.dvk-kanban-cols { display: flex; gap: 12px; align-items: flex-start; overflow-x: auto; padding-bottom: 12px; height: 100%; }
.dvk-kcol {
  flex: 0 0 264px;
  display: flex;
  flex-direction: column;
  background: var(--dvk-panel);
  border: var(--dvk-hairline) solid var(--dvk-border);
  border-radius: var(--dvk-radius);
  max-height: 100%;
}
.dvk-kcol-over { border-color: var(--dvk-primary); box-shadow: 0 0 0 2px var(--dvk-primary-soft); }
.dvk-kcol-head { display: flex; align-items: center; gap: 6px; padding: 10px 10px 8px; border-bottom: var(--dvk-hairline) solid var(--dvk-border); }
.dvk-kcol-title { flex: 1; display: inline-flex; align-items: center; font-weight: 600; font-size: 13.5px; min-width: 0; cursor: default; }
.dvk-kcol-count { font-weight: 400; color: var(--dvk-text-3); font-size: 12px; background: var(--dvk-panel-2); border-radius: 999px; padding: 0 7px; margin-left: 6px; }
.dvk-kcol-head-actions { display: flex; gap: 2px; opacity: 0; }
.dvk-kcol-head:hover .dvk-kcol-head-actions { opacity: 1; }
.dvk-kcol-body { display: flex; flex-direction: column; gap: 8px; padding: 10px; overflow-y: auto; min-height: 60px; }
.dvk-kcard {
  background: var(--dvk-panel-2);
  border: var(--dvk-hairline) solid var(--dvk-border);
  border-radius: var(--dvk-radius-sm);
  padding: 9px 10px;
  cursor: grab;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.dvk-kcard:active { cursor: grabbing; }
.dvk-kcard-done { opacity: .65; }
.dvk-kcard-done .dvk-kcard-title { text-decoration: line-through; }
.dvk-kcard-head { display: flex; align-items: flex-start; gap: 8px; }
.dvk-kcard-head input { margin-top: 3px; accent-color: var(--dvk-done); }
.dvk-kcard-title { flex: 1; background: none; border: 0; padding: 0; font: inherit; color: var(--dvk-text); cursor: pointer; text-align: left; }
.dvk-kcard-labels { display: flex; flex-wrap: wrap; gap: 4px; }
.dvk-kcard-due { display: inline-flex; align-items: center; gap: 3px; font-size: 11.5px; color: var(--dvk-text-3); }
.dvk-kcard-actions { display: flex; gap: 2px; opacity: 0; align-self: flex-end; }
.dvk-kcard:hover .dvk-kcard-actions { opacity: 1; }
.dvk-kcard-new { cursor: default; background: var(--dvk-primary-soft); }
.dvk-kcol-add { width: 100%; justify-content: flex-start; }
.dvk-kcol-new { flex: 0 0 220px; gap: 8px; background: transparent; border-style: dashed; }

/* ---------------- gantt ---------------- */
.dvk-gantt-view { display: flex; flex-direction: column; gap: 12px; height: 100%; }
.dvk-gantt-toolbar { align-self: flex-start; }
.dvk-gantt-scroll { flex: 1; overflow: auto; border: var(--dvk-hairline) solid var(--dvk-border); border-radius: var(--dvk-radius); background: var(--dvk-panel); }
.dvk-gantt-grid { min-width: 100%; }
.dvk-gantt-header { display: flex; position: sticky; top: 0; z-index: 2; background: var(--dvk-panel-2); }
.dvk-gantt-label-col { flex: 0 0 220px; width: 220px; padding: 8px 10px; font-weight: 600; font-size: 12.5px; border-right: var(--dvk-hairline) solid var(--dvk-border); position: sticky; left: 0; background: var(--dvk-panel-2); z-index: 3; }
.dvk-gantt-timeline { position: relative; }
.dvk-gantt-months { position: relative; height: 22px; border-bottom: var(--dvk-hairline) solid var(--dvk-border); }
.dvk-gantt-month { position: absolute; top: 4px; font-size: 11px; color: var(--dvk-text-3); font-weight: 600; }
.dvk-gantt-days { display: flex; }
.dvk-gantt-day-head { flex: 0 0 auto; text-align: center; font-size: 11px; color: var(--dvk-text-3); padding: 3px 0; border-left: var(--dvk-hairline) solid var(--dvk-border); }
.dvk-gantt-day-head.dvk-weekend { background: color-mix(in srgb, var(--dvk-text-3) 8%, transparent); }
.dvk-gantt-day-head.dvk-today-col { color: var(--dvk-primary); font-weight: 700; }
.dvk-gantt-empty { grid-column: 1 / -1; }
.dvk-gantt-row { display: flex; align-items: center; border-bottom: var(--dvk-hairline) solid var(--dvk-border); }
.dvk-gantt-row:hover { background: var(--dvk-panel-2); }
.dvk-gantt-row-title { max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dvk-gantt-track { position: relative; height: 38px; }
.dvk-gantt-today { position: absolute; top: 0; bottom: 0; width: 2px; background: var(--dvk-danger); z-index: 1; }
.dvk-gantt-bar {
  position: absolute;
  top: 8px;
  height: 22px;
  border: 0;
  border-radius: 6px;
  color: #fff;
  font-size: 11.5px;
  padding: 0 8px;
  cursor: pointer;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dvk-prio-bg-0 { background: var(--dvk-primary); }
.dvk-prio-bg-1 { background: #64748b; }
.dvk-prio-bg-2 { background: #d97706; }
.dvk-prio-bg-3 { background: var(--dvk-danger); }
.dvk-gantt-bar-done { opacity: .55; text-decoration: line-through; }
.dvk-gantt-nodates { margin-top: 14px; }
.dvk-gantt-nodates-title { font-size: 12.5px; color: var(--dvk-text-3); margin-bottom: 8px; }

/* ---------------- secondary screens ---------------- */
.dvk-screen { display: flex; flex-direction: column; gap: 14px; height: 100%; overflow-y: auto; padding: 4px 20px 24px; }
.dvk-screen-head { display: flex; align-items: center; gap: 12px; }
.dvk-screen-title { margin: 0; font-size: 17px; font-weight: 650; flex: 1; }
.dvk-screen-action { margin-left: auto; }
.dvk-label-list, .dvk-trash-body { display: flex; flex-direction: column; gap: 8px; }
.dvk-label-row, .dvk-trash-row {
  display: flex;
  align-items: center;
  gap: 10px;
  background: var(--dvk-panel);
  border: var(--dvk-hairline) solid var(--dvk-border);
  border-radius: var(--dvk-radius-sm);
  padding: 8px 12px;
}
.dvk-label-row-edit { flex-wrap: wrap; gap: 8px; background: var(--dvk-primary-soft); }
.dvk-label-dot { width: 12px; height: 12px; border-radius: 50%; flex: 0 0 auto; }
.dvk-label-name { font-weight: 550; }
.dvk-label-count { color: var(--dvk-text-3); font-size: 12px; }
.dvk-row-actions { margin-left: auto; display: flex; align-items: center; gap: 6px; }
.dvk-label-composer { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-top: auto; padding-top: 12px; border-top: var(--dvk-hairline) solid var(--dvk-border); }
.dvk-label-composer .dvk-input-sm { flex: 1; min-width: 160px; }
.dvk-swatches { display: flex; gap: 6px; flex-wrap: wrap; }
.dvk-swatch { width: 22px; height: 22px; border-radius: 50%; border: 2px solid transparent; cursor: pointer; padding: 0; }
.dvk-swatch-on { border-color: var(--dvk-text); box-shadow: 0 0 0 2px var(--dvk-panel); }
.dvk-trash-section { display: flex; flex-direction: column; gap: 6px; }
.dvk-trash-section-title { font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: .05em; color: var(--dvk-text-3); }
.dvk-trash-row-title { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* ---------------- modal / states ---------------- */
.dvk-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1000;
  background: rgba(15, 20, 30, 0.45);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 60px 20px 20px;
  overflow: auto;
}
.dvk-modal {
  width: min(620px, 100%);
  background: var(--dvk-panel);
  border-radius: var(--dvk-radius);
  box-shadow: var(--dvk-shadow);
  padding: 18px;
}
.dvk-loading, .dvk-error {
  margin: auto;
  text-align: center;
  color: var(--dvk-text-3);
  padding: 48px 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
}
.dvk-error p { color: var(--dvk-danger); margin: 0; max-width: 480px; word-break: break-word; }

/* touch: always reveal hover-only actions */
@media (pointer: coarse) {
  .dvk-task-actions, .dvk-kcol-head-actions, .dvk-kcard-actions { opacity: 1; }
}
@media (max-width: 720px) {
  .dvk-shell { flex-direction: column; }
  .dvk-gantt-label-col { width: 140px; flex-basis: 140px; }
  .dvk-screen { padding: 4px 12px 18px; }
}
.dvk-head-nav { display: inline-flex; align-items: center; gap: 6px; }
.dvk-head-nav .dvk-badge { margin-left: 2px; }
.dvk-main { width: 100%; }

.dvk-ext-link { display: inline-flex; align-items: center; color: var(--dvk-text-2); opacity: .65; text-decoration: none; border-radius: 5px; padding: 2px; }
.dvk-ext-link:hover { opacity: 1; color: var(--dvk-primary); }
.dvk-sync-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--dvk-danger); margin-left: 4px; display: inline-block; }
.dvk-source-list { display: flex; flex-direction: column; gap: 10px; }
.dvk-source-card { background: var(--dvk-panel); border: var(--dvk-hairline) solid var(--dvk-border); border-radius: var(--dvk-radius); padding: 12px 14px; display: flex; flex-direction: column; gap: 6px; }
.dvk-source-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.dvk-source-name { font-weight: 600; display: inline-flex; align-items: center; gap: 8px; min-width: 0; }
.dvk-source-off { font-size: 11px; font-weight: 500; color: var(--dvk-text-3); border: 1px solid var(--dvk-border); border-radius: 999px; padding: 1px 8px; }
.dvk-source-actions { display: inline-flex; gap: 6px; flex-shrink: 0; }
.dvk-source-meta { font-size: 12.5px; color: var(--dvk-text-2); word-break: break-all; }
.dvk-source-ok { font-size: 12.5px; color: var(--dvk-done); }
.dvk-source-err { font-size: 12.5px; color: var(--dvk-danger); word-break: break-word; }
.dvk-sync-form { display: flex; flex-direction: column; gap: 12px; max-width: 640px; }
.dvk-field { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.dvk-field > span { font-size: 12.5px; font-weight: 600; color: var(--dvk-text-2); }
.dvk-field-hint { font-size: 11.5px; color: var(--dvk-text-3); }
.dvk-field-row { display: flex; gap: 14px; align-items: flex-end; flex-wrap: wrap; }
.dvk-fieldmap { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 12px; }
.dvk-check-row { flex-direction: row !important; align-items: center; gap: 6px; }
.dvk-check-row > span { font-weight: 500; }
.dvk-textarea { resize: vertical; font-family: inherit; min-height: 52px; }
.dvk-form-actions { display: flex; gap: 8px; margin-top: 4px; }
.dvk-table-title { display: inline-flex; align-items: center; gap: 6px; }
@keyframes dvk-spin { to { transform: rotate(360deg); } }
@media (max-width: 720px) { .dvk-fieldmap { grid-template-columns: 1fr; } .dvk-source-head { flex-direction: column; align-items: stretch; } }
`;

/* ===== p8-apply.js ===== */
    /* ------------------------------------------------------------------ */
    /* Cordis client plugin entry                                          */
    /* ------------------------------------------------------------------ */
    return {
      inject: ['slots', 'layout', 'locale'],
      apply(ctx) {
        // Bilingual dictionary for the host locale service. The panel's own
        // t() keeps working even if registration is unavailable. Owned by an
        // effect so HMR/unload can tear it down.
        ctx.effect(() => {
          try {
            const dispose = ctx.locale.register(NS, { zh: DICT.zh, en: DICT.en });
            return typeof dispose === 'function' ? dispose : undefined;
          } catch (_) {
            /* best-effort: the panel keeps its own t() */
          }
          return undefined;
        });

        // Follow the host language live when the runtime exposes a snapshot.
        // sidebarReady gates re-registration until the first sidebar inject.
        var sidebarReady = false;
        ctx.effect(() => {
          try {
            let lastLang = localeStore.get();
            const readLocale = () => {
              const snap = ctx.locale && ctx.locale.getSnapshot ? ctx.locale.getSnapshot() : null;
              const id = snap && (snap.locale || snap.id || snap.activeLocale);
              if (typeof id === 'string') {
                const lang = id.toLowerCase().startsWith('zh') ? 'zh' : 'en';
                if (lang !== lastLang) {
                  lastLang = lang;
                  localeStore.set(lang);
                  if (sidebarReady) registerSidebar();
                }
              }
            };
            readLocale();
            if (ctx.locale && typeof ctx.locale.subscribe === 'function') {
              return ctx.locale.subscribe(readLocale);
            }
          } catch (_) {
            /* navigator.language fallback already set */
          }
          return undefined;
        });

        // Plugin-owned global stylesheet, removed on unload/HMR.
        const style = document.createElement('style');
        style.setAttribute('data-' + PLUGIN_ID, '');
        style.textContent = CSS;
        ctx.effect(() => {
          document.head.appendChild(style);
          return () => style.remove();
        });

        // Full-page panel: root "main" keyed slot, addressed by `key` (NOT id)
        // and registered BEFORE the sidebar row — the host hides rows whose
        // target panel is missing. The key value equals the sidebar row id.
        ctx.slots.inject('main', () =>
          ctx.slots.register({ name: 'main', key: PLUGIN_ID }, Panel),
        );

        // Sidebar entry: icon component + metadata; shell renders the row
        // chrome. Re-registering on language change refreshes the label; the
        // stable panel id makes the keyed slot replace the previous entry.
        function registerSidebar() {
          try {
            ctx.slots.inject('sidebar.panellist', () =>
              ctx.slots.register(
                { name: 'sidebar.panellist', id: PLUGIN_ID, order: 100, label: t('app.title') },
                SidebarIcon,
              ),
            );
          } catch (_) {
            /* slot not available yet */
          }
        }
        registerSidebar();
        sidebarReady = true;
      },
    };
  },
});
