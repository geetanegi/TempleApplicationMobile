/**
 * WebSocket service using SockJS + STOMP for chat and notifications.
 * One connection per app. Notification and chat subscriptions are restored
 * after a reconnect, because a dropped socket otherwise stays silent.
 */
import SockJS from 'sockjs-client';
import { Client } from '@stomp/stompjs';
import { environment } from '../constant';

let stompClient = null;
let connectPromise = null;
let notificationSub = null;
let notificationUserId = null;
let notificationHandler = null;
const notificationListeners = new Set();
const chatSubs = {};
const chatHandlers = {};

function getWsFullUrl() {
  const base = environment.baseUrl.replace(/\/api\/?$/, '').replace(/\/$/, '');
  return base + '/ws';
}

function subscribeNotifications() {
  if (!stompClient?.connected || notificationUserId == null) return;
  if (!notificationHandler && notificationListeners.size === 0) return;
  if (notificationSub) {
    try { notificationSub.unsubscribe(); } catch (e) { /* already closed */ }
    notificationSub = null;
  }
  notificationSub = stompClient.subscribe('/topic/notifications/' + notificationUserId, (message) => {
    try {
      const payload = JSON.parse(message.body);
      if (notificationHandler) notificationHandler(payload);
      notificationListeners.forEach((listener) => {
        try { listener(payload); } catch (e) { console.warn('WebSocket notification listener error', e); }
      });
    } catch (e) {
      console.warn('WebSocket notification parse error', e);
    }
  });
}

/** Extra listeners for the same notification topic. Does not replace the dashboard handler. */
export function addNotificationListener(listener) {
  if (typeof listener !== 'function') return () => {};
  notificationListeners.add(listener);
  subscribeNotifications();
  return () => notificationListeners.delete(listener);
}

function subscribeThreadNow(threadId) {
  const key = String(threadId);
  if (!stompClient?.connected || !chatHandlers[key]) return;
  if (chatSubs[key]) {
    try { chatSubs[key].unsubscribe(); } catch (e) { /* already closed */ }
    delete chatSubs[key];
  }
  chatSubs[key] = stompClient.subscribe('/topic/chat/thread/' + key, (message) => {
    try {
      chatHandlers[key](JSON.parse(message.body));
    } catch (e) {
      console.warn('WebSocket chat message parse error', e);
    }
  });
}

function restoreSubscriptions() {
  subscribeNotifications();
  Object.keys(chatHandlers).forEach(subscribeThreadNow);
}

/**
 * Connect to WebSocket. Safe to call more than once: later calls reuse the
 * same socket and can still register the notification handler.
 * @param {object} callbacks - { onNotifications: (payload) => {} }
 * @returns {Promise<Client>}
 */
export function connectWebSocket(userId, callbacks = {}) {
  if (userId != null) notificationUserId = userId;
  if (callbacks.onNotifications) notificationHandler = callbacks.onNotifications;

  if (stompClient?.connected) {
    restoreSubscriptions();
    return Promise.resolve(stompClient);
  }

  if (connectPromise) {
    return connectPromise.then((client) => {
      restoreSubscriptions();
      return client;
    });
  }

  connectPromise = new Promise((resolve, reject) => {
    const url = getWsFullUrl();
    const client = new Client({
      // React Native's WebSocket is reliable; SockJS xhr fallbacks often are not.
      webSocketFactory: () => new SockJS(url, null, { transports: ['websocket'] }),
      reconnectDelay: 3000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      onConnect: () => {
        stompClient = client;
        restoreSubscriptions();
        resolve(client);
      },
      onStompError: (frame) => {
        console.warn('STOMP error', frame);
        if (!stompClient?.connected) {
          reject(new Error(frame.headers?.message || 'WebSocket error'));
        }
      },
    });
    client.activate();
  }).finally(() => {
    connectPromise = null;
  });

  return connectPromise;
}

/**
 * Subscribe to a chat thread. The handler is kept so a reconnect can subscribe again.
 */
export function subscribeChatThread(threadId, onMessage) {
  if (threadId == null) return null;
  const key = String(threadId);
  chatHandlers[key] = onMessage;
  subscribeThreadNow(key);
  return chatSubs[key] || null;
}

export function unsubscribeChatThread(threadId) {
  const key = String(threadId);
  if (chatSubs[key]) {
    try { chatSubs[key].unsubscribe(); } catch (e) { /* already closed */ }
    delete chatSubs[key];
  }
  delete chatHandlers[key];
}

export function disconnectWebSocket() {
  if (stompClient) {
    try {
      stompClient.deactivate();
    } catch (e) {
      console.warn('WebSocket disconnect error', e);
    }
  }
  stompClient = null;
  connectPromise = null;
  notificationSub = null;
  notificationHandler = null;
  notificationListeners.clear();
  Object.keys(chatSubs).forEach((key) => delete chatSubs[key]);
  Object.keys(chatHandlers).forEach((key) => delete chatHandlers[key]);
}

export function isWebSocketConnected() {
  return stompClient?.connected === true;
}
