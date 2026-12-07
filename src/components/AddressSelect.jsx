import { memo, useDeferredValue, useEffect, useId, useMemo, useRef, useState } from "react";
const normalize = (value) =>
  String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLocaleLowerCase("vi");
function AddressSelect({
  label,
  value,
  options,
  onChange,
  disabled = false,
  loading = false,
  placeholder = "Chọn địa chỉ",
  required = false,
  name,
}) {
  const id = useId();
  const ref = useRef(null);
  const keyboardNav = useRef(false);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const indexed = useMemo(
    () => options.map((item) => ({ item, search: normalize(`${item.name} ${item.code}`) })),
    [options],
  );
  const deferredQuery = useDeferredValue(query),
    needle = normalize(deferredQuery);
  const matches = useMemo(
    () => (open ? indexed.filter((row) => row.search.includes(needle)).map((row) => row.item) : []),
    [indexed, needle, open],
  );
  const [limit, setLimit] = useState(40);
  const visibleMatches = useMemo(() => matches.slice(0, limit), [matches, limit]);
  const selected = useMemo(() => options.find((item) => item.code === value), [options, value]);
  const expanded = open && !disabled && !loading;
  const choose = (item) => {
    onChange(item.code);
    setOpen(false);
    setQuery("");
  };
  useEffect(() => {
    if (!open) return;
    const doc = ref.current.ownerDocument;
    const outside = (event) => {
      if (!ref.current?.contains(event.target)) setOpen(false);
    };
    doc.addEventListener("pointerdown", outside);
    return () => doc.removeEventListener("pointerdown", outside);
  }, [open]);
  useEffect(() => {
    if (!expanded || !keyboardNav.current) return;
    keyboardNav.current = false;
    ref.current?.querySelectorAll('[role="option"]')[active]?.scrollIntoView({ block: "nearest" });
  }, [active, expanded]);
  return (
    <div
      className="address-select"
      ref={ref}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <label htmlFor={id}>{label}</label>
      <div className="address-select-control">
        <input
          id={id}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-busy={query !== deferredQuery}
          aria-controls={`${id}-options`}
          aria-activedescendant={expanded && visibleMatches[active] ? `${id}-option-${active}` : undefined}
          required={required}
          disabled={disabled || loading}
          autoComplete="off"
          placeholder={loading ? "Đang tải địa chỉ…" : placeholder}
          value={expanded ? query : selected?.name || ""}
          onFocus={() => {
            setOpen(true);
            setQuery("");
            setActive(0);
          }}
          onClick={() => {
            if (!expanded) {
              setOpen(true);
              setQuery("");
              setActive(0);
            }
          }}
          onChange={(event) => {
            setLimit(40);
            setQuery(event.target.value);
            setActive(0);
            setOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              keyboardNav.current = true;
              setOpen(true);
              if (
                event.key === "ArrowDown" &&
                active === visibleMatches.length - 1 &&
                limit < matches.length
              ) {
                setLimit(limit + 40);
                setActive(active + 1);
                return;
              }
              setActive((current) =>
                !expanded || !visibleMatches.length
                  ? 0
                  : (current + (event.key === "ArrowDown" ? 1 : -1) + visibleMatches.length) %
                    visibleMatches.length,
              );
            }
            if (event.key === "Enter" && expanded) {
              event.preventDefault();
              if (query === deferredQuery && visibleMatches[active]) choose(visibleMatches[active]);
            }
            if (event.key === "Escape" && expanded) {
              event.preventDefault();
              event.stopPropagation();
              setOpen(false);
            }
          }}
        />
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </div>
      {name && <input type="hidden" name={name} value={value} />}
      {expanded && (
        <div
          id={`${id}-options`}
          role="listbox"
          onScroll={(event) => {
            const list = event.currentTarget;
            if (limit < matches.length && list.scrollHeight - list.scrollTop - list.clientHeight < 48)
              setLimit(limit + 40);
          }}
          aria-label={label}
          className="address-select-options"
        >
          {visibleMatches.map((item, index) => (
            <button
              type="button"
              tabIndex={-1}
              role="option"
              id={`${id}-option-${index}`}
              key={item.code}
              aria-selected={item.code === value}
              className={index === active ? "is-active" : ""}
              onPointerDown={(event) => event.preventDefault()}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(item)}
            >
              <span>{item.name}</span>
              {item.meta && <small>{item.meta}</small>}
              {item.code === value && <span aria-hidden="true">✓</span>}
            </button>
          ))}
          {matches.length > visibleMatches.length && (
            <p className="address-select-more">
              Còn {matches.length - visibleMatches.length} địa chỉ khác — cuộn để xem thêm.
            </p>
          )}
          {!matches.length && <p>Không tìm thấy địa chỉ phù hợp.</p>}
        </div>
      )}
    </div>
  );
}

export default memo(AddressSelect);
