        // =========================================================================
        // 1. STATE & KONFIGURASI DEFAULT SISTEM
        // =========================================================================
        const STORAGE_KEY = 'giveawayOfficialPortalState_v2';
        const SESSION_KEY = 'giveawayOfficialActiveSession_v2';

        const defaultState = {
            programName: 'Giveaway Official 2026',
            totalPool: 200000000,
            prizeAmount: 20000000,
            adminCredentials: {
                username: 'admin',
                pin: '123456',
                displayName: 'Super Admin'
            },
            claims: [
                {
                    id: 'TRX-849207',
                    name: 'Rina Marlina',
                    method: 'DANA',
                    account: '081234567890',
                    wa: '081234567890',
                    amount: 20000000,
                    status: 'PAID',
                    approvedBy: 'Super Admin',
                    date: '03 Des 2026, 10:15',
                    testimony: 'Alhamdulillah beneran cair Rp 20.000.000 masuk ke saldo DANA tanpa potongan biaya sepeserpun! Transparan dan terpercaya.',
                    showTestimony: true
                },
                {
                    id: 'TRX-849206',
                    name: 'Dimas Pratama',
                    method: 'BCA',
                    account: '7310982311',
                    wa: '081345678901',
                    amount: 20000000,
                    status: 'PAID',
                    approvedBy: 'Super Admin',
                    date: '02 Des 2026, 19:05',
                    testimony: 'Terima kasih banyak Admin! Hadiah sudah mendarat mulus di rekening BCA saya lengkap dengan nomor referensi resminya.',
                    showTestimony: true
                },
                {
                    id: 'TRX-849205',
                    name: 'Siti Nurhaliza',
                    method: 'BRI',
                    account: '034101009821',
                    wa: '082156789012',
                    amount: 20000000,
                    status: 'PAID',
                    approvedBy: 'Super Admin',
                    date: '02 Des 2026, 11:15',
                    testimony: 'Awalnya sempat ragu, tapi karena tidak diminta biaya admin sama sekali ternyata memang 100% amanah dan cair utuh.',
                    showTestimony: true
                },
                {
                    id: 'TRX-849204',
                    name: 'Fajar Hidayat',
                    method: 'GoPay',
                    account: '085711223344',
                    wa: '085711223344',
                    amount: 20000000,
                    status: 'PENDING',
                    approvedBy: '-',
                    date: '03 Des 2026, 15:40',
                    testimony: 'Semoga pengajuan pencairan saya segera diverifikasi oleh Admin. Terima kasih!',
                    showTestimony: true
                }
            ]
        };

        let appState = loadState();
        let currentSession = loadSession(); // { role: 'user' | 'admin', identifier: string }
        let activeReceiptData = null;

        function loadState() {
            try {
                const raw = localStorage.getItem(STORAGE_KEY);
                if (raw) {
                    const parsed = JSON.parse(raw);
                    if (parsed && Array.isArray(parsed.claims) && parsed.adminCredentials) {
                        return parsed;
                    }
                }
            } catch (err) {
                console.warn('Gagal memuat state:', err);
            }
            return structuredClone(defaultState);
        }

        function saveState() {
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
            } catch (err) {
                console.warn('Gagal menyimpan state:', err);
            }
            renderAll();
        }

        function loadSession() {
            try {
                const raw = localStorage.getItem(SESSION_KEY);
                return raw ? JSON.parse(raw) : null;
            } catch {
                return null;
            }
        }

        function saveSession(sessionObj) {
            currentSession = sessionObj;
            try {
                if (sessionObj) localStorage.setItem(SESSION_KEY, JSON.stringify(sessionObj));
                else localStorage.removeItem(SESSION_KEY);
            } catch (err) {
                console.warn('Gagal menyimpan sesi:', err);
            }
        }

        // =========================================================================
        // 2. UTILITAS FORMAT & NOTIFIKASI TOAST
        // =========================================================================
        function escapeHtml(str) {
            return String(str || '')
                .replace(/&/g, '&amp;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;');
        }

        function formatRupiah(num) {
            return new Intl.NumberFormat('id-ID', {
                style: 'currency',
                currency: 'IDR',
                minimumFractionDigits: 0
            }).format(num || 0);
        }

        function maskAccount(acc) {
            const clean = String(acc || '');
            if (clean.length <= 4) return '****';
            return '****' + clean.slice(-4);
        }

        function normalizePhone(raw) {
            let digits = String(raw || '').replace(/[^0-9]/g, '');
            if (digits.startsWith('62')) digits = '0' + digits.slice(2);
            else if (digits.startsWith('8')) digits = '0' + digits;
            return digits;
        }

        function showToast(message, type = 'success') {
            const container = document.getElementById('toast-container');
            const toast = document.createElement('div');
            const isErr = type === 'error';

            toast.className = `pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl border text-xs font-bold fade-in ${
                isErr
                    ? 'bg-rose-950 text-rose-100 border-rose-800'
                    : 'bg-slate-900 text-white border-slate-700'
            }`;

            toast.innerHTML = `
                <i data-lucide="${isErr ? 'alert-circle' : 'check-circle-2'}" class="w-4 h-4 ${isErr ? 'text-rose-400' : 'text-emerald-400'} shrink-0"></i>
                <span class="leading-snug">${escapeHtml(message)}</span>
            `;
            container.appendChild(toast);
            lucide.createIcons();

            setTimeout(() => {
                toast.style.opacity = '0';
                toast.style.transition = 'opacity 0.25s ease';
                setTimeout(() => toast.remove(), 250);
            }, 3200);
        }

        // =========================================================================
        // 3. SISTEM LOGIN PESERTA & AKUN ADMIN
        // =========================================================================
        function switchAuthRole(role) {
            hideAuthError();
            const btnUser = document.getElementById('role-btn-user');
            const btnAdmin = document.getElementById('role-btn-admin');
            const formUser = document.getElementById('auth-form-user');
            const formAdmin = document.getElementById('auth-form-admin');

            if (role === 'admin') {
                btnAdmin.className = 'py-2.5 px-3 rounded-xl text-xs font-extrabold transition flex items-center justify-center gap-1.5 bg-slate-900 text-white shadow-sm cursor-pointer';
                btnUser.className = 'py-2.5 px-3 rounded-xl text-xs font-extrabold transition flex items-center justify-center gap-1.5 text-slate-500 hover:text-slate-800 cursor-pointer';
                formUser.classList.add('hidden');
                formAdmin.classList.remove('hidden');
                document.getElementById('hint-admin-pin').textContent = appState.adminCredentials.pin;
            } else {
                btnUser.className = 'py-2.5 px-3 rounded-xl text-xs font-extrabold transition flex items-center justify-center gap-1.5 bg-white text-indigo-700 shadow-sm cursor-pointer';
                btnAdmin.className = 'py-2.5 px-3 rounded-xl text-xs font-extrabold transition flex items-center justify-center gap-1.5 text-slate-500 hover:text-slate-800 cursor-pointer';
                formAdmin.classList.add('hidden');
                formUser.classList.remove('hidden');
            }
            lucide.createIcons();
        }

        function showAuthError(msg) {
            const box = document.getElementById('auth-error-box');
            document.getElementById('auth-error-text').textContent = msg;
            box.classList.remove('hidden');
        }

        function hideAuthError() {
            document.getElementById('auth-error-box').classList.add('hidden');
        }

        function quickFillUser(phone) {
            document.getElementById('user-phone-input').value = phone;
            hideAuthError();
        }

        function quickFillAdmin() {
            document.getElementById('admin-username-input').value = appState.adminCredentials.username;
            document.getElementById('admin-pin-input').value = appState.adminCredentials.pin;
            hideAuthError();
        }

        function togglePinVisibility() {
            const input = document.getElementById('admin-pin-input');
            const icon = document.getElementById('pin-eye-icon');
            if (input.type === 'password') {
                input.type = 'text';
                icon.setAttribute('data-lucide', 'eye-off');
            } else {
                input.type = 'password';
                icon.setAttribute('data-lucide', 'eye');
            }
            lucide.createIcons();
        }

        function handleUserLogin(e) {
            e.preventDefault();
            const phone = normalizePhone(document.getElementById('user-phone-input').value);
            if (!phone.startsWith('08') || phone.length < 10 || phone.length > 14) {
                showAuthError('Masukkan nomor HP Indonesia yang valid (1014 digit, diawali 08).');
                return;
            }
            saveSession({ role: 'user', identifier: phone });
            enterApp('home');
            showToast('Selamat datang! Masuk dengan nomor ' + phone);
        }

        function handleAdminLogin(e) {
            e.preventDefault();
            const user = document.getElementById('admin-username-input').value.trim();
            const pin = document.getElementById('admin-pin-input').value.trim();

            if (user.toLowerCase() !== appState.adminCredentials.username.toLowerCase() || pin !== appState.adminCredentials.pin) {
                showAuthError('Username Admin atau PIN Keamanan tidak sesuai.');
                return;
            }
            saveSession({ role: 'admin', identifier: appState.adminCredentials.username });
            enterApp('admin');
            showToast('Login Akun Admin berhasil!');
        }

        function handleQuickAdminUnlock(e) {
            e.preventDefault();
            const user = document.getElementById('quick-admin-user').value.trim();
            const pin = document.getElementById('quick-admin-pin').value.trim();

            if (user.toLowerCase() !== appState.adminCredentials.username.toLowerCase() || pin !== appState.adminCredentials.pin) {
                showToast('Username atau PIN Admin salah!', 'error');
                return;
            }
            saveSession({ role: 'admin', identifier: appState.adminCredentials.username });
            closeModal('modal-admin-switch');
            e.target.reset();
            renderAll();
            showToast('Akses Akun Admin berhasil dibuka!');
        }

        function enterApp(initialTab = 'home') {
            document.getElementById('auth-screen').classList.add('hidden');
            const shell = document.getElementById('main-app-shell');
            shell.classList.remove('hidden');
            shell.classList.add('flex');

            if (currentSession && currentSession.role === 'user') {
                const accInput = document.getElementById('claim-account');
                const waInput = document.getElementById('claim-wa');
                if (accInput && !accInput.value) accInput.value = currentSession.identifier;
                if (waInput && !waInput.value) waInput.value = currentSession.identifier;
            }

            switchTab(initialTab);
            renderAll();
        }

        function handleLogout() {
            saveSession(null);
            const shell = document.getElementById('main-app-shell');
            shell.classList.add('hidden');
            shell.classList.remove('flex');
            document.getElementById('auth-screen').classList.remove('hidden');
            hideAuthError();
            showToast('Sesi telah diakhiri.');
        }

        // =========================================================================
        // 4. NAVIGASI TAB & PENGAJUAN KLAIM PESERTA
        // =========================================================================
        function switchTab(tabName) {
            const tabs = ['home', 'claim', 'testimony', 'admin'];
            tabs.forEach(t => {
                document.getElementById(`tab-${t}`).classList.add('hidden');
                const btn = document.getElementById(`nav-${t}`);
                btn.classList.remove('text-indigo-600');
                btn.classList.add('text-slate-400');
                btn.querySelector('span:last-child').classList.replace('font-extrabold', 'font-semibold');
            });

            document.getElementById(`tab-${tabName}`).classList.remove('hidden');
            const active = document.getElementById(`nav-${tabName}`);
            active.classList.remove('text-slate-400');
            active.classList.add('text-indigo-600');
            active.querySelector('span:last-child').classList.replace('font-semibold', 'font-extrabold');
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }

        function handleClaimSubmit(e) {
            e.preventDefault();
            const name = document.getElementById('claim-name').value.trim();
            const method = document.getElementById('claim-method').value;
            const account = document.getElementById('claim-account').value.replace(/[^0-9]/g, '').trim();
            const wa = normalizePhone(document.getElementById('claim-wa').value);
            const testimony = document.getElementById('claim-testimony').value.trim();

            if (!name || account.length < 6) {
                showToast('Nama lengkap dan nomor rekening/HP wajib diisi dengan benar.', 'error');
                return;
            }
            if (!wa.startsWith('08') || wa.length < 10) {
                showToast('Masukkan nomor WhatsApp yang valid (contoh: 081234567890).', 'error');
                return;
            }

            const now = new Date();
            const dateStr = now.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) + ', ' +
                            now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

            const newClaim = {
                id: 'TRX-' + Math.floor(100000 + Math.random() * 900000),
                name,
                method,
                account,
                wa,
                amount: appState.prizeAmount,
                status: 'PENDING',
                approvedBy: '-',
                date: dateStr,
                testimony: testimony || `Terima kasih ${appState.programName}, saya telah mengajukan pencairan ke ${method}.`,
                showTestimony: true
            };

            appState.claims.unshift(newClaim);
            saveState();
            e.target.reset();
            showToast(`Pengajuan ${newClaim.id} terkirim! Menunggu verifikasi Admin.`);
            switchTab('home');
        }

        // =========================================================================
        // 5. AKSI KHUSUS AKUN ADMIN
        // =========================================================================
        function ensureAdminAccess() {
            if (!currentSession || currentSession.role !== 'admin') {
                showToast('Akses ditolak. Silakan login sebagai Admin terlebih dahulu.', 'error');
                return false;
            }
            return true;
        }

        function approveDisbursement(claimId) {
            if (!ensureAdminAccess()) return;
            const claim = appState.claims.find(c => c.id === claimId);
            if (!claim) return;

            const totalPaid = appState.claims
                .filter(c => c.status === 'PAID')
                .reduce((sum, c) => sum + c.amount, 0);

            if (totalPaid + claim.amount > appState.totalPool) {
                showToast('Sisa anggaran tidak mencukupi! Tambah total anggaran di Pengaturan Admin.', 'error');
                return;
            }

            claim.status = 'PAID';
            claim.approvedBy = appState.adminCredentials.displayName;
            saveState();
            showToast(`Berhasil mencairkan ${formatRupiah(claim.amount)} ke ${claim.name}!`);
        }

        function rejectDisbursement(claimId) {
            if (!ensureAdminAccess()) return;
            const claim = appState.claims.find(c => c.id === claimId);
            if (!claim) return;
            claim.status = 'REJECTED';
            claim.showTestimony = false;
            saveState();
            showToast(`Pengajuan ${claim.id} ditandai Ditolak.`);
        }

        function deleteClaimRecord(claimId) {
            if (!ensureAdminAccess()) return;
            appState.claims = appState.claims.filter(c => c.id !== claimId);
            saveState();
            showToast('Data transaksi dihapus permanen.');
        }

        function toggleTestimony(claimId) {
            if (!ensureAdminAccess()) return;
            const claim = appState.claims.find(c => c.id === claimId);
            if (claim) {
                claim.showTestimony = !claim.showTestimony;
                saveState();
                showToast(claim.showTestimony ? 'Testimoni ditampilkan ke publik' : 'Testimoni disembunyikan');
            }
        }

        function handleSaveAdminSettings(e) {
            e.preventDefault();
            if (!ensureAdminAccess()) return;

            const progName = document.getElementById('set-program-name').value.trim();
            const newPool = parseInt(document.getElementById('set-total-pool').value, 10);
            const newPrize = parseInt(document.getElementById('set-prize-amount').value, 10);
            const newUser = document.getElementById('set-admin-user').value.trim();
            const newPin = document.getElementById('set-admin-pin').value.trim();

            if (newPin.length !== 6) {
                showToast('PIN Admin wajib terdiri dari 6 digit angka.', 'error');
                return;
            }

            appState.programName = progName || 'Giveaway Official';
            appState.totalPool = Math.max(newPrize, newPool);
            appState.prizeAmount = newPrize;
            appState.adminCredentials.username = newUser || 'admin';
            appState.adminCredentials.pin = newPin;

            saveSession({ role: 'admin', identifier: appState.adminCredentials.username });
            saveState();
            closeModal('modal-admin-settings');
            showToast('Pengaturan Akun Admin & Dana berhasil diperbarui!');
        }

        function handleAdminAddWinner(e) {
            e.preventDefault();
            if (!ensureAdminAccess()) return;

            const name = document.getElementById('manual-name').value.trim();
            const method = document.getElementById('manual-method').value;
            const account = document.getElementById('manual-account').value.replace(/[^0-9]/g, '').trim();
            const testimony = document.getElementById('manual-testimony').value.trim();

            const totalPaid = appState.claims.filter(c => c.status === 'PAID').reduce((s, c) => s + c.amount, 0);
            if (totalPaid + appState.prizeAmount > appState.totalPool) {
                showToast('Sisa saldo anggaran tidak mencukupi untuk menambah pemenang.', 'error');
                return;
            }

            const now = new Date();
            const dateStr = now.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) + ', ' +
                            now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

            appState.claims.unshift({
                id: 'TRX-' + Math.floor(100000 + Math.random() * 900000),
                name,
                method,
                account,
                wa: account.startsWith('08') ? account : '081234567890',
                amount: appState.prizeAmount,
                status: 'PAID',
                approvedBy: appState.adminCredentials.displayName,
                date: dateStr,
                testimony: testimony || `Terima kasih ${appState.programName}, hadiah ${formatRupiah(appState.prizeAmount)} sudah masuk ke ${method} saya!`,
                showTestimony: true
            });

            saveState();
            e.target.reset();
            closeModal('modal-add-winner');
            showToast(`Pemenang ${name} berhasil diterbitkan!`);
        }

        function resetAllDemoData() {
            if (!ensureAdminAccess()) return;
            appState = structuredClone(defaultState);
            saveSession({ role: 'admin', identifier: appState.adminCredentials.username });
            saveState();
            closeModal('modal-admin-settings');
            showToast('Semua data dan akun admin dikembalikan ke pengaturan awal.');
        }

        // =========================================================================
        // 6. KONTROL MODAL & SALIN RESI DIGITAL
        // =========================================================================
        function openAdminSettingsModal() {
            if (!ensureAdminAccess()) return;
            document.getElementById('set-program-name').value = appState.programName;
            document.getElementById('set-total-pool').value = appState.totalPool;
            document.getElementById('set-prize-amount').value = appState.prizeAmount;
            document.getElementById('set-admin-user').value = appState.adminCredentials.username;
            document.getElementById('set-admin-pin').value = appState.adminCredentials.pin;
            openModal('modal-admin-settings');
        }

        function openAddManualWinnerModal() {
            if (!ensureAdminAccess()) return;
            openModal('modal-add-winner');
        }

        function openAdminSwitchModal() {
            openModal('modal-admin-switch');
        }

        function openReceiptModal(claimId) {
            const claim = appState.claims.find(c => c.id === claimId);
            if (!claim) return;
            activeReceiptData = claim;

            document.getElementById('receipt-txid').textContent = claim.id;
            document.getElementById('receipt-date').textContent = claim.date;
            document.getElementById('receipt-name').textContent = claim.name;
            document.getElementById('receipt-method').textContent = `${claim.method} (${maskAccount(claim.account)})`;
            document.getElementById('receipt-approver').textContent = claim.approvedBy || 'Admin Resmi';
            document.getElementById('receipt-amount').textContent = formatRupiah(claim.amount);
            document.getElementById('receipt-program-footer').textContent = appState.programName;

            openModal('modal-receipt');
        }

        function copyReceiptDetails() {
            if (!activeReceiptData) return;
            const text = `BUKTI TRANSFER RESMI - ${appState.programName}\n` +
                         `Kode Ref: ${activeReceiptData.id}\n` +
                         `Penerima: ${activeReceiptData.name}\n` +
                         `Tujuan: ${activeReceiptData.method} (${maskAccount(activeReceiptData.account)})\n` +
                         `Nominal: ${formatRupiah(activeReceiptData.amount)}\n` +
                         `Status: TERVERIFIKASI CAIR`;

            const temp = document.createElement('textarea');
            temp.value = text;
            temp.style.position = 'fixed';
            temp.style.left = '-9999px';
            document.body.appendChild(temp);
            temp.select();
            document.execCommand('copy');
            document.body.removeChild(temp);
            showToast('Detail resi transfer berhasil disalin!');
        }

        function openModal(id) {
            const el = document.getElementById(id);
            el.classList.remove('hidden');
            el.classList.add('flex');
        }

        function closeModal(id) {
            const el = document.getElementById(id);
            el.classList.add('hidden');
            el.classList.remove('flex');
        }

        // =========================================================================
        // 7. RENDER ANTARMUKA DINAMIS
        // =========================================================================
        function renderAll() {
            const isAdmin = currentSession && currentSession.role === 'admin';

            // Header Info
            document.getElementById('header-program-title').textContent = appState.programName;
            document.getElementById('claim-prize-display').textContent = formatRupiah(appState.prizeAmount);

            const roleBadge = document.getElementById('header-role-badge');
            const sessionLabel = document.getElementById('header-session-label');

            if (isAdmin) {
                roleBadge.textContent = 'Akun Admin';
                roleBadge.className = 'text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-slate-900 text-amber-300 border border-slate-700';
                sessionLabel.textContent = `Admin Aktif  @${appState.adminCredentials.username}`;
                document.getElementById('admin-locked-view').classList.add('hidden');
                document.getElementById('admin-unlocked-view').classList.remove('hidden');
                document.getElementById('admin-profile-id').textContent = appState.adminCredentials.username;
            } else {
                roleBadge.textContent = 'Peserta';
                roleBadge.className = 'text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200';
                sessionLabel.textContent = currentSession ? `Peserta  ${currentSession.identifier}` : 'Mode Publik';
                document.getElementById('admin-locked-view').classList.remove('hidden');
                document.getElementById('admin-unlocked-view').classList.add('hidden');
            }

            // Kalkulasi Dana
            const paidClaims = appState.claims.filter(c => c.status === 'PAID');
            const pendingClaims = appState.claims.filter(c => c.status === 'PENDING');
            const totalPaid = paidClaims.reduce((sum, c) => sum + c.amount, 0);
            const remaining = Math.max(0, appState.totalPool - totalPaid);
            const pct = appState.totalPool > 0 ? Math.min(100, Math.round((totalPaid / appState.totalPool) * 100)) : 0;

            document.getElementById('app-total-pool').textContent = formatRupiah(appState.totalPool);
            document.getElementById('app-pool-disbursed').textContent = formatRupiah(totalPaid);
            document.getElementById('app-pool-remaining').textContent = formatRupiah(remaining);
            document.getElementById('app-pool-progress').style.width = `${pct}%`;

            document.getElementById('admin-total-pool').textContent = formatRupiah(appState.totalPool);
            document.getElementById('admin-remaining-pool').textContent = formatRupiah(remaining);

            // Badge Antrean Admin di Bottom Nav
            const navBadge = document.getElementById('nav-admin-badge');
            if (pendingClaims.length > 0) {
                navBadge.textContent = pendingClaims.length;
                navBadge.classList.remove('hidden');
            } else {
                navBadge.classList.add('hidden');
            }

            // Filter Pencarian di Beranda
            const searchQuery = (document.getElementById('search-tx-input')?.value || '').toLowerCase().trim();
            const filteredHomeClaims = appState.claims.filter(c =>
                c.name.toLowerCase().includes(searchQuery) ||
                c.id.toLowerCase().includes(searchQuery) ||
                c.method.toLowerCase().includes(searchQuery)
            );
            document.getElementById('home-winner-count').textContent = `${filteredHomeClaims.length} Transaksi`;

            // Render Feed Beranda
            const feedEl = document.getElementById('app-disbursement-feed');
            if (filteredHomeClaims.length === 0) {
                feedEl.innerHTML = `<div class="bg-white p-6 rounded-2xl border border-slate-200 text-center text-xs text-slate-400">Tidak ada transaksi yang cocok dengan pencarian.</div>`;
            } else {
                feedEl.innerHTML = filteredHomeClaims.map(c => {
                    const safeId = escapeHtml(c.id);
                    const safeName = escapeHtml(c.name);
                    const safeMethod = escapeHtml(c.method);
                    const safeMasked = escapeHtml(maskAccount(c.account));
                    const safeDate = escapeHtml(c.date.split(',')[0]);
                    const initial = escapeHtml(c.name.charAt(0).toUpperCase());

                    let avatarStyle = 'bg-amber-100 text-amber-700';
                    let badgeHtml = `<span class="inline-block text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full mt-0.5">Menunggu Admin</span>`;

                    if (c.status === 'PAID') {
                        avatarStyle = 'bg-emerald-100 text-emerald-700';
                        badgeHtml = `<button type="button" onclick="openReceiptModal('${safeId}')" class="text-[10px] font-extrabold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2.5 py-0.5 rounded-full mt-0.5 transition cursor-pointer">Cair &bull; Lihat Resi</button>`;
                    } else if (c.status === 'REJECTED') {
                        avatarStyle = 'bg-rose-100 text-rose-700';
                        badgeHtml = `<span class="inline-block text-[10px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full mt-0.5">Ditolak</span>`;
                    }

                    return `
                    <div class="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center justify-between gap-2">
                        <div class="flex items-center gap-3 min-w-0">
                            <div class="w-10 h-10 rounded-full ${avatarStyle} flex items-center justify-center font-black text-sm shrink-0">
                                ${initial}
                            </div>
                            <div class="min-w-0">
                                <div class="text-xs font-extrabold text-slate-900 truncate">${safeName}</div>
                                <div class="text-[11px] text-slate-500 truncate">${safeMethod} (${safeMasked}) &bull; ${safeDate}</div>
                                <div class="text-[9px] font-mono text-slate-400">${safeId}</div>
                            </div>
                        </div>
                        <div class="text-right shrink-0">
                            <div class="text-xs font-black text-slate-900">${formatRupiah(c.amount)}</div>
                            ${badgeHtml}
                        </div>
                    </div>`;
                }).join('');
            }

            // Render Tab Testimoni (Hanya yang statusnya PAID & showTestimony = true)
            const validTestimonies = appState.claims.filter(c => c.status === 'PAID' && c.showTestimony && c.testimony);
            const testiEl = document.getElementById('app-testimonials-list');
            if (validTestimonies.length === 0) {
                testiEl.innerHTML = `<div class="bg-white p-6 rounded-2xl border border-slate-200 text-center text-xs text-slate-400">Belum ada testimoni terverifikasi yang ditampilkan.</div>`;
            } else {
                testiEl.innerHTML = validTestimonies.map(c => `
                    <div class="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs space-y-2.5">
                        <div class="flex items-center justify-between gap-2">
                            <div class="flex items-center gap-2.5 min-w-0">
                                <div class="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 font-black flex items-center justify-center text-xs shrink-0">
                                    ${escapeHtml(c.name.charAt(0).toUpperCase())}
                                </div>
                                <div class="min-w-0">
                                    <div class="text-xs font-extrabold text-slate-900 flex items-center gap-1 truncate">
                                        <span class="truncate">${escapeHtml(c.name)}</span>
                                        <i data-lucide="badge-check" class="w-3.5 h-3.5 text-blue-500 shrink-0"></i>
                                    </div>
                                    <div class="text-[10px] text-slate-400 font-mono">${escapeHtml(c.id)} &bull; ${escapeHtml(c.method)}</div>
                                </div>
                            </div>
                            <button type="button" onclick="openReceiptModal('${escapeHtml(c.id)}')" class="text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-full shrink-0 cursor-pointer">
                                Resi Sah
                            </button>
                        </div>
                        <p class="text-xs text-slate-600 italic leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
                            "${escapeHtml(c.testimony)}"
                        </p>
                    </div>
                `).join('');
            }

            // Render Daftar Pengelolaan Admin
            if (isAdmin) {
                const filterVal = document.getElementById('admin-filter-status').value;
                const adminList = appState.claims.filter(c => filterVal === 'ALL' || c.status === filterVal);
                const adminContainer = document.getElementById('admin-claims-list');

                if (adminList.length === 0) {
                    adminContainer.innerHTML = `<div class="bg-white p-6 rounded-2xl border border-slate-200 text-center text-xs text-slate-400">Tidak ada data pada filter status ini.</div>`;
                } else {
                    adminContainer.innerHTML = adminList.map(c => {
                        const safeId = escapeHtml(c.id);
                        const safeName = escapeHtml(c.name);
                        const safeMethod = escapeHtml(c.method);
                        const safeAccount = escapeHtml(c.account);
                        const safeWa = escapeHtml(c.wa || '-');

                        let statusChip = `<span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">Menunggu Transfer</span>`;
                        let buttonsHtml = `
                            <button type="button" onclick="rejectDisbursement('${safeId}')" class="bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-extrabold px-3 py-1.5 rounded-xl transition cursor-pointer">
                                Tolak
                            </button>
                            <button type="button" onclick="approveDisbursement('${safeId}')" class="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold px-3.5 py-1.5 rounded-xl shadow-xs transition cursor-pointer">
                                Setujui & Cairkan
                            </button>
                        `;

                        if (c.status === 'PAID') {
                            statusChip = `<span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">Sudah Cair</span>`;
                            buttonsHtml = `
                                <button type="button" onclick="deleteClaimRecord('${safeId}')" class="text-slate-400 hover:text-rose-600 p-1.5 cursor-pointer" title="Hapus Data">
                                    <i data-lucide="trash-2" class="w-4 h-4"></i>
                                </button>
                                <button type="button" onclick="openReceiptModal('${safeId}')" class="bg-slate-900 text-white text-xs font-bold px-3 py-1.5 rounded-xl cursor-pointer">
                                    Lihat Struk
                                </button>
                            `;
                        } else if (c.status === 'REJECTED') {
                            statusChip = `<span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800">Ditolak</span>`;
                            buttonsHtml = `
                                <button type="button" onclick="deleteClaimRecord('${safeId}')" class="bg-rose-50 text-rose-700 text-xs font-bold px-3 py-1.5 rounded-xl cursor-pointer">
                                    Hapus Permanen
                                </button>
                            `;
                        }

                        return `
                        <div class="bg-white p-4 rounded-2xl border ${c.status === 'PENDING' ? 'border-amber-300 shadow-sm' : 'border-slate-200'} space-y-2.5">
                            <div class="flex justify-between items-start gap-2">
                                <div>
                                    <div class="flex items-center gap-1.5">
                                        <span class="text-[10px] font-mono font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded">${safeId}</span>
                                        ${statusChip}
                                    </div>
                                    <h4 class="text-sm font-black text-slate-900 mt-1">${safeName}</h4>
                                    <p class="text-xs text-slate-600 font-semibold">${safeMethod} &bull; <span class="font-mono text-indigo-700 font-extrabold">${safeAccount}</span></p>
                                    <p class="text-[11px] text-emerald-700 font-semibold">WA: <span class="font-mono">${safeWa}</span></p>
                                </div>
                                <div class="text-right">
                                    <div class="text-sm font-black text-slate-900">${formatRupiah(c.amount)}</div>
                                    <div class="text-[10px] text-slate-400">${escapeHtml(c.date)}</div>
                                </div>
                            </div>

                            <div class="flex items-center justify-between pt-2.5 border-t border-slate-100">
                                <button type="button" onclick="toggleTestimony('${safeId}')" class="text-[11px] font-bold flex items-center gap-1 ${c.showTestimony ? 'text-indigo-600' : 'text-slate-400'} cursor-pointer">
                                    <i data-lucide="${c.showTestimony ? 'eye' : 'eye-off'}" class="w-3.5 h-3.5"></i>
                                    ${c.showTestimony ? 'Testimoni Publik' : 'Disembunyikan'}
                                </button>
                                <div class="flex items-center gap-1.5">
                                    ${buttonsHtml}
                                </div>
                            </div>
                        </div>`;
                    }).join('');
                }
            }

            lucide.createIcons();
        }

        // =========================================================================
        // 8. INISIALISASI SAAT HALAMAN DIMUAT
        // =========================================================================
        window.addEventListener('DOMContentLoaded', () => {
            if (currentSession) {
                enterApp(currentSession.role === 'admin' ? 'admin' : 'home');
            } else {
                lucide.createIcons();
            }
        });
