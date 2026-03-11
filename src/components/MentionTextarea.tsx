import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import "./scss/MentionTextarea.scss";
import { users } from "../types/users";
import type { User } from "../types/types";
import { getActiveMention, replaceMention } from "../types/utils";

type DropdownPosition = {
  top: number;
  left: number;
};

export default function MentionTextarea() {
  const [value, setValue] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [caretPosition, setCaretPosition] = useState(0);
  const [dropdownPosition, setDropdownPosition] = useState<DropdownPosition>({
    top: 0,
    left: 0,
  });
  const [mentionRange, setMentionRange] = useState<{
    start: number;
    end: number;
  } | null>(null);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const mirrorRef = useRef<HTMLDivElement | null>(null);

  const filteredUsers = useMemo(() => {
    const mention = getActiveMention(value, caretPosition);

    if (!mention) return [];

    const q = mention.query.toLowerCase();

    return users.filter((user) => {
      return (
        user.fullName.toLowerCase().includes(q) ||
        user.username.toLowerCase().includes(q)
      );
    });
  }, [value, caretPosition]);

  const updateDropdown = useCallback(() => {
    const textarea = textareaRef.current;
    const mirror = mirrorRef.current;

    if (!textarea || !mirror) return;

    const caret = textarea.selectionStart ?? 0;
    const mention = getActiveMention(value, caret);

    if (!mention) {
      setIsOpen(false);
      setMentionRange(null);
      return;
    }

    setMentionRange({ start: mention.start, end: mention.end });

    const textBeforeCaret = value.slice(0, caret);

    mirror.innerHTML = "";
    mirror.textContent = textBeforeCaret;

    const marker = document.createElement("span");
    marker.textContent = "\u200b";
    mirror.appendChild(marker);

    const markerRect = marker.getBoundingClientRect();
    const wrapperRect = wrapperRef.current?.getBoundingClientRect();

    if (wrapperRect) {
      setDropdownPosition({
        top: markerRect.top - wrapperRect.top + 24,
        left: markerRect.left - wrapperRect.left,
      });
    }

    mirror.innerHTML = "";

    setIsOpen(true);
    setActiveIndex(0);
  }, [value]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    updateDropdown();
  }, [updateDropdown]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const syncCaretPosition = () => {
    const textarea = textareaRef.current;

    if (!textarea) return;

    setCaretPosition(textarea.selectionStart ?? 0);
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setValue(e.target.value);
    setCaretPosition(e.target.selectionStart ?? 0);
  };

  const handleSelectUser = (user: User) => {
    if (!mentionRange) return;

    const result = replaceMention(
      value,
      mentionRange.start,
      mentionRange.end,
      user.username,
    );
    setValue(result.value);
    setIsOpen(false);

    requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(result.caret, result.caret);
        setCaretPosition(result.caret);
      }
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!isOpen || filteredUsers.length === 0) {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filteredUsers.length);
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex(
        (prev) => (prev - 1 + filteredUsers.length) % filteredUsers.length,
      );
    }

    if (e.key === "Enter" || e.key === "Tab") {
      e.preventDefault();
      handleSelectUser(filteredUsers[activeIndex]);
    }

    if (e.key === "Escape") {
      e.preventDefault();
      setIsOpen(false);
    }
  };

  const handleBlur = () => {
    setTimeout(() => {
      setIsOpen(false);
    }, 150);
  };

  return (
    <div className="mention-wrapper" ref={wrapperRef}>
      <h1 className="mention-title">Textarea with mentions</h1>

      <div className="mention-field">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onClick={syncCaretPosition}
          onKeyUp={syncCaretPosition}
          onSelect={syncCaretPosition}
          onBlur={handleBlur}
          placeholder="Type @ to mention a user..."
          className="mention-textarea"
          rows={10}
        />

        <div className="mention-mirror" ref={mirrorRef} aria-hidden="true" />

        {isOpen && filteredUsers.length > 0 && (
          <ul
            className="mention-dropdown"
            style={{
              top: dropdownPosition.top,
              left: dropdownPosition.left,
            }}
          >
            {filteredUsers.map((user, index) => (
              <li
                key={user.id}
                className={`mention-dropdown__item ${index === activeIndex ? "is-active" : ""}`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handleSelectUser(user)}
              >
                <div className="mention-dropdown__name">{user.fullName}</div>
                <div className="mention-dropdown__username">
                  @{user.username}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
