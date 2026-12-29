"use client";

import { useEffect, useRef, useCallback } from "react";
import { Sun, Moon, Plus, Trash2, Mail, Volume2 } from "lucide-react";
import { useChatContext } from "./ChatProvider";
import { setReadAloud, useCanSpeak, useReadAloud } from "./speech";

interface MenuDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
}

export function MenuDropdown({ isOpen, onClose, triggerRef }: MenuDropdownProps) {
  const { resolvedTheme, newConversation, clearChat, setTheme, openContact, t } = useChatContext();
  const speechAvailable = useCanSpeak();
  const readAloud = useReadAloud();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const trapFocus = useCallback((e: KeyboardEvent) => {
    const focusableElements = dropdownRef.current?.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    if (!focusableElements || focusableElements.length === 0) return;

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    if (e.shiftKey && document.activeElement === firstElement) {
      e.preventDefault();
      lastElement.focus();
    } else if (!e.shiftKey && document.activeElement === lastElement) {
      e.preventDefault();
      firstElement.focus();
    }
  }, []);

  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if (e.key === "Escape") {
      onClose();
      triggerRef.current?.focus();
    } else if (e.key === "Tab") {
      trapFocus(e);
    }
  }, [onClose, triggerRef, trapFocus]);

  const handleClickOutside = useCallback((e: MouseEvent) => {
    if (
      dropdownRef.current &&
      !dropdownRef.current.contains(e.target as Node) &&
      triggerRef.current &&
      !triggerRef.current.contains(e.target as Node)
    ) {
      onClose();
    }
  }, [onClose, triggerRef]);

  useEffect(() => {
    if (isOpen) {
      previousFocusRef.current = document.activeElement as HTMLElement;
      dropdownRef.current?.focus();
      document.addEventListener("keydown", handleKeyDown);
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, handleKeyDown, handleClickOutside]);

  const handleNewConversation = () => {
    newConversation();
    onClose();
  };

  const handleClearChat = () => {
    clearChat();
    onClose();
  };

  const handleContact = () => {
    openContact();
    onClose();
  };

  const handleThemeToggle = () => {
    const newTheme = resolvedTheme === "dark" ? "light" : "dark";
    setTheme(newTheme);
  };

  if (!isOpen) return null;

  return (
    // Anchored under the header's "More" button (the header is position: relative).
    <div className="absolute right-3 top-full z-50 mt-1">
      <div
        className="fixed inset-0"
        aria-hidden="true"
        onClick={onClose}
      />
      <div
        ref={dropdownRef}
        tabIndex={-1}
        className="relative w-56 rounded-xl border shadow-lg overflow-hidden"
        style={{
          borderColor: "var(--color-menu-border)",
          backgroundColor: "var(--color-menu-bg)",
        }}
        role="menu"
        aria-orientation="vertical"
      >
        <button
          onClick={handleNewConversation}
          className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-left transition-colors"
          style={{
            color: "var(--color-menu-item-text)",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--color-menu-item-hover)")}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
          role="menuitem"
        >
          <Plus className="h-4 w-4 flex-shrink-0" style={{ color: "var(--color-brand-navy)" }} />
          <span>{t("New conversation")}</span>
        </button>

        <button
          onClick={handleClearChat}
          className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-left transition-colors"
          style={{
            color: "var(--color-menu-item-text)",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--color-menu-item-hover)")}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
          role="menuitem"
        >
          <Trash2 className="h-4 w-4 flex-shrink-0" style={{ color: "var(--color-brand-red)" }} />
          <span>{t("Clear chat")}</span>
        </button>

        <button
          onClick={handleContact}
          className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-left transition-colors"
          style={{
            color: "var(--color-menu-item-text)",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--color-menu-item-hover)")}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
          role="menuitem"
        >
          <Mail className="h-4 w-4 flex-shrink-0" style={{ color: "var(--color-brand-navy)" }} />
          <span>{t("Contact admin")}</span>
        </button>

        <button
          onClick={handleThemeToggle}
          className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-left transition-colors"
          style={{
            color: "var(--color-menu-item-text)",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--color-menu-item-hover)")}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
          role="menuitem"
        >
          {resolvedTheme === "dark" ? (
            <Sun className="h-4 w-4 flex-shrink-0" style={{ color: "var(--color-brand-navy)" }} />
          ) : (
            <Moon className="h-4 w-4 flex-shrink-0" style={{ color: "var(--color-brand-navy)" }} />
          )}
          <span>{resolvedTheme === "dark" ? t("Light mode") : t("Dark mode")}</span>
        </button>

        {speechAvailable && (
          <button
            type="button"
            onClick={() => {
              setReadAloud(!readAloud);
              onClose();
              triggerRef.current?.focus();
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-left transition-colors"
            style={{ color: "var(--color-menu-item-text)" }}
            onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--color-menu-item-hover)")}
            onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
            role="menuitemcheckbox"
            aria-checked={readAloud}
          >
            <Volume2 className="h-4 w-4 flex-shrink-0" style={{ color: "var(--color-brand-navy)" }} />
            <span>{t(readAloud ? "Read answers aloud: on" : "Read answers aloud: off")}</span>
          </button>
        )}

      </div>
    </div>
  );
}