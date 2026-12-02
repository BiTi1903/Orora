import { createContext, useContext } from "react";

// Cho các ô chọn font từng phần biết site đang dùng "Font chữ toàn site" hay "Tùy chỉnh từng phần".
export const BrandTypographyContext = createContext("custom");
export const useBrandTypographyMode = () => useContext(BrandTypographyContext);
