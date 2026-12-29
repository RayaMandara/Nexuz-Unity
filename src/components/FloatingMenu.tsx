"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Lock, X as XIcon } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";
const FloatingMenu = () => {
  const { t } = useLanguage();
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [adminPassword, setAdminPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");


  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const session=await fetch("/api/session",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({password:adminPassword})}).catch(()=>null);
    if(session?.ok){
      setShowAdminModal(false);
      setAdminPassword("");
      setPasswordError("");
      window.location.href = "/admin";
    } else {
      setPasswordError(t("admin_password_error") || "Password salah!");
    }
  };
  return (
    <>
      <button onClick={() => setShowAdminModal(true)}>Admin</button>
      {/* Admin Password Modal */}
      <AnimatePresence>
        {showAdminModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setShowAdminModal(false);
                setAdminPassword("");
                setPasswordError("");
              }}
              className="fixed inset-0 bg-black/80 backdrop-blur-md z-[60]"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="fixed inset-0 z-[70] flex items-center justify-center p-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="archive-login rounded-2xl max-w-md w-full border border-white/20 shadow-2xl p-6">
                <div className="flex justify-between items-center mb-4">
                  <div className="flex items-center gap-2">
                    <Lock className="w-6 h-6 text-white" />
                    <h2 className="text-xl font-bold text-white">
                      {t("admin_title") || "Admin Access"}
                    </h2>
                  </div>
                  <button
                    onClick={() => {
                      setShowAdminModal(false);
                      setAdminPassword("");
                      setPasswordError("");
                    }}
                    className="text-gray-400 hover:text-white transition-colors"
                  >
                    <XIcon className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleAdminLogin}>
                  <p className="text-gray-400 text-sm mb-4">
                    {t("admin_description") ||
                      "Masukkan password untuk mengakses panel admin."}
                  </p>
                  <input
                    type="password"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder={t("admin_password_placeholder") || "Password"}
                    autoFocus
                    className="w-full bg-white/10 border border-white/20 rounded-lg py-2 px-4 text-white mb-3 focus:outline-none focus:border-white/50"
                  />
                  {passwordError && (
                    <p className="text-[var(--gold)] text-sm mb-3">{passwordError}</p>
                  )}
                  <button
                    type="submit"
                    className="w-full bg-white text-black font-semibold py-2 rounded-lg hover:bg-gray-200 transition"
                  >
                    {t("admin_login") || "Login"}
                  </button>
                </form>

                <p className="text-[var(--muted)] text-xs text-center mt-4">
                  {t("admin_contact") ||
                    "Hubungi admin untuk mendapatkan password"}
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

export default FloatingMenu;
