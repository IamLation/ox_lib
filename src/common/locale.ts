import { createLocales } from "../../package/common/locale";

const Locale = createLocales<typeof import("../../locales/en.json")>();

export default Locale;
