// ============================================
// Group Chat Component — Department-scoped messaging
// ============================================

import { getUser } from '../utils/auth.js';
import { apiGetChatMessages, apiSendChatMessage, apiEditChatMessage, apiDeleteChatMessage } from '../utils/api.js';
import { showToast } from '../utils/ui.js';

export function createGroupChatWidget() {
    const user = getUser();
    const dept = user?.department || 'Your Department';
    const batch = user?.batch || '24';

    return `
    <div class="card animate-fade-in-up stagger-3" id="group-chat-card" style="padding:0;overflow:hidden;display:flex;flex-direction:column;max-height:400px;">
      <div style="padding:12px 16px;border-bottom:1px solid rgba(255,255,255,0.08);display:flex;align-items:center;justify-content:space-between;background:rgba(0,0,0,0.2);flex-shrink:0;">
        <div style="display:flex;align-items:center;gap:8px;">
          <i class="fas fa-comments" style="color:var(--accent-primary);font-size:14px;"></i>
          <span style="font-weight:600;font-size:14px;color:var(--text-primary);">Department Chat</span>
        </div>
        <span style="font-size:10px;color:var(--text-tertiary);background:rgba(255,255,255,0.05);padding:2px 8px;border-radius:12px;">${dept} · Batch ${batch}</span>
      </div>
      <div id="chat-messages" style="flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:6px;min-height:150px;max-height:280px;">
        <div style="color:var(--text-tertiary);font-size:12px;text-align:center;padding:20px 0;"><i class="fas fa-spinner fa-spin"></i> Loading messages...</div>
      </div>
      <div style="padding:8px 12px;border-top:1px solid rgba(255,255,255,0.08);background:rgba(0,0,0,0.15);display:flex;gap:8px;align-items:center;flex-shrink:0;">
        <input type="text" id="chat-input" placeholder="Type a message..." maxlength="500"
          style="flex:1;padding:6px 10px;font-size:12px;background:rgba(255,255,255,0.05);border:1px solid rgba(255,255,255,0.1);border-radius:6px;color:var(--text-primary);outline:none;" />
        <span id="chat-char-count" style="font-size:10px;color:var(--text-tertiary);min-width:35px;text-align:right;">0/500</span>
        <button id="chat-send-btn" class="btn btn-primary" style="padding:6px 12px;font-size:12px;height:30px;min-height:30px;display:flex;align-items:center;gap:4px;">
          <i class="fas fa-paper-plane" style="font-size:10px;"></i> Send
        </button>
      </div>
    </div>
  `;
}

export function initGroupChat() {
    const messagesEl = document.getElementById('chat-messages');
    const inputEl = document.getElementById('chat-input');
    const sendBtn = document.getElementById('chat-send-btn');
    const charCount = document.getElementById('chat-char-count');
    if (!messagesEl || !inputEl || !sendBtn) return;

    const currentUser = getUser();
    let currentUserId = null;
    let editingId = null;
    let pollTimer = null;

    // Character counter
    inputEl.addEventListener('input', () => {
        const len = inputEl.value.length;
        charCount.textContent = `${len}/500`;
        charCount.style.color = len > 450 ? 'var(--danger)' : 'var(--text-tertiary)';
    });

    function formatTime(dateStr) {
        try {
            if (!dateStr) return '';
            const d = new Date(dateStr);
            if (isNaN(d.getTime())) return '';
            const now = new Date();
            const diffMs = now - d;
            const diffMins = Math.floor(diffMs / 60000);
            if (diffMins < 1) return 'Just now';
            if (diffMins < 60) return `${diffMins}m ago`;
            const diffHrs = Math.floor(diffMins / 60);
            if (diffHrs < 24) return `${diffHrs}h ago`;
            return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        } catch { return ''; }
    }

    function escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }

    function renderMessages(messages) {
        if (!messages || messages.length === 0) {
            messagesEl.innerHTML = `
        <div style="text-align:center;padding:30px 0;color:var(--text-tertiary);">
          <i class="fas fa-comments" style="font-size:24px;margin-bottom:8px;display:block;opacity:0.3;"></i>
          <div style="font-size:12px;">No messages yet. Be the first to say hello!</div>
        </div>`;
            return;
        }

        messagesEl.innerHTML = messages.map(msg => {
            const isOwn = msg.user_id === currentUserId;
            const editedTag = msg.edited_at ? '<span style="font-size:9px;color:var(--text-tertiary);font-style:italic;"> (edited)</span>' : '';
            const actionBtns = isOwn ? `
        <div class="chat-msg-actions" style="display:none;position:absolute;top:2px;right:4px;gap:2px;">
          <button class="chat-edit-btn" data-id="${msg.id}" data-msg="${escapeHtml(msg.message)}" style="background:none;border:none;color:var(--text-tertiary);cursor:pointer;padding:2px 4px;font-size:10px;" title="Edit"><i class="fas fa-pen"></i></button>
          <button class="chat-delete-btn" data-id="${msg.id}" style="background:none;border:none;color:var(--danger);cursor:pointer;padding:2px 4px;font-size:10px;opacity:0.7;" title="Delete"><i class="fas fa-trash"></i></button>
        </div>` : '';

            return `
        <div class="chat-msg" data-msg-id="${msg.id}" style="position:relative;display:flex;flex-direction:column;${isOwn ? 'align-items:flex-end;' : 'align-items:flex-start;'}">
          <div style="max-width:85%;padding:6px 10px;border-radius:${isOwn ? '10px 10px 2px 10px' : '10px 10px 10px 2px'};background:${isOwn ? 'var(--accent-primary)' : 'rgba(255,255,255,0.08)'};color:${isOwn ? 'var(--text-on-accent)' : 'var(--text-primary)'};font-size:12px;line-height:1.4;word-break:break-word;position:relative;">
            ${!isOwn ? `<div style="font-size:10px;font-weight:600;color:var(--warning);margin-bottom:2px;">${escapeHtml(msg.user_name)}</div>` : ''}
            <span>${escapeHtml(msg.message)}</span>${editedTag}
            ${actionBtns}
          </div>
          <div style="font-size:9px;color:var(--text-tertiary);margin-top:1px;padding:0 4px;">${formatTime(msg.created_at)}</div>
        </div>`;
        }).join('');

        // Hover to show action buttons
        messagesEl.querySelectorAll('.chat-msg').forEach(el => {
            const actions = el.querySelector('.chat-msg-actions');
            if (actions) {
                el.addEventListener('mouseenter', () => actions.style.display = 'flex');
                el.addEventListener('mouseleave', () => actions.style.display = 'none');
            }
        });

        // Edit buttons
        messagesEl.querySelectorAll('.chat-edit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = btn.dataset.id;
                const oldMsg = btn.dataset.msg;
                editingId = id;
                inputEl.value = oldMsg;
                inputEl.focus();
                sendBtn.innerHTML = '<i class="fas fa-check" style="font-size:10px;"></i> Save';
                charCount.textContent = `${oldMsg.length}/500`;
            });
        });

        // Delete buttons
        messagesEl.querySelectorAll('.chat-delete-btn').forEach(btn => {
            btn.addEventListener('click', async (e) => {
                e.stopPropagation();
                const id = btn.dataset.id;
                if (!confirm('Delete this message?')) return;
                try {
                    await apiDeleteChatMessage(id);
                    const msgEl = messagesEl.querySelector(`[data-msg-id="${id}"]`);
                    if (msgEl) msgEl.remove();
                    showToast('Message deleted');
                } catch (err) {
                    showToast('Failed to delete', 'error');
                }
            });
        });

        // Auto-scroll to bottom
        messagesEl.scrollTop = messagesEl.scrollHeight;
    }

    async function loadMessages() {
        try {
            const data = await apiGetChatMessages();
            currentUserId = data.currentUserId;
            renderMessages(data.messages);
        } catch (err) {
            messagesEl.innerHTML = `<div style="color:var(--danger);font-size:12px;text-align:center;padding:20px 0;">Failed to load chat</div>`;
        }
    }

    async function handleSend() {
        const text = inputEl.value.trim();
        if (!text) return;

        sendBtn.disabled = true;
        sendBtn.innerHTML = '<i class="fas fa-spinner fa-spin" style="font-size:10px;"></i>';

        try {
            if (editingId) {
                await apiEditChatMessage(editingId, text);
                editingId = null;
                sendBtn.innerHTML = '<i class="fas fa-paper-plane" style="font-size:10px;"></i> Send';
            } else {
                await apiSendChatMessage(text);
            }
            inputEl.value = '';
            charCount.textContent = '0/500';
            await loadMessages();
        } catch (err) {
            showToast(err.message || 'Failed to send', 'error');
        } finally {
            sendBtn.disabled = false;
            if (!editingId) {
                sendBtn.innerHTML = '<i class="fas fa-paper-plane" style="font-size:10px;"></i> Send';
            }
        }
    }

    sendBtn.addEventListener('click', handleSend);
    inputEl.addEventListener('keypress', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    });

    // Cancel edit on Escape
    inputEl.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && editingId) {
            editingId = null;
            inputEl.value = '';
            charCount.textContent = '0/500';
            sendBtn.innerHTML = '<i class="fas fa-paper-plane" style="font-size:10px;"></i> Send';
        }
    });

    // Clear any existing orphaned timer before starting a new one
    if (window.chatPollTimer) {
        clearInterval(window.chatPollTimer);
    }

    // Initial load
    loadMessages();

    // Poll for new messages every 10 seconds
    window.chatPollTimer = setInterval(loadMessages, 10000);

    // Cleanup on ANY navigation (using History API pushState/replaceState interceptors if available, or just unmount hooks)
    const cleanup = () => {
        if (window.chatPollTimer) {
            clearInterval(window.chatPollTimer);
            window.chatPollTimer = null;
        }
        window.removeEventListener('hashchange', cleanup);
        window.removeEventListener('popstate', cleanup);
        window.removeEventListener('routeChanged', cleanup);
    };

    window.addEventListener('hashchange', cleanup);
    window.addEventListener('popstate', cleanup);

    // Using the custom event actually fired by src/utils/router.js
    window.addEventListener('routeChanged', cleanup);
}
