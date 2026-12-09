// Halaman detail & chapter ada di komiku.org (mangaku.guru sudah mati).
// Daftar, pencarian, genre & populer ada di api.komiku.org.
const baseUrl = process.env.KOMIKU_URL || 'https://komiku.org/';
const baseApi = process.env.API_KOMIKU_URL || 'https://api.komiku.org';

export {
    baseApi,
    baseUrl
}
