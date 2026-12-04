export interface Wilaya {
    code: string;
    name: string;
    lat: number;
    lng: number;
}

export const WILAYAS: Wilaya[] = [
    { code: '01', name: 'Adrar', lat: 27.8742, lng: -0.2939 },
    { code: '02', name: 'Chlef', lat: 36.1652, lng: 1.3345 },
    { code: '03', name: 'Laghouat', lat: 33.8, lng: 2.8651 },
    { code: '04', name: 'Oum El Bouaghi', lat: 35.8754, lng: 7.1135 },
    { code: '05', name: 'Batna', lat: 35.5559, lng: 6.1741 },
    { code: '06', name: 'Béjaïa', lat: 36.7509, lng: 5.0567 },
    { code: '07', name: 'Biskra', lat: 34.8481, lng: 5.7281 },
    { code: '08', name: 'Béchar', lat: 31.6167, lng: -2.2167 },
    { code: '09', name: 'Blida', lat: 36.47, lng: 2.8277 },
    { code: '10', name: 'Bouira', lat: 36.3749, lng: 3.902 },
    { code: '11', name: 'Tamanrasset', lat: 22.785, lng: 5.5228 },
    { code: '12', name: 'Tébessa', lat: 35.4042, lng: 8.1242 },
    { code: '13', name: 'Tlemcen', lat: 34.8783, lng: -1.315 },
    { code: '14', name: 'Tiaret', lat: 35.371, lng: 1.317 },
    { code: '15', name: 'Tizi Ouzou', lat: 36.7118, lng: 4.0459 },
    { code: '16', name: 'Alger', lat: 36.7538, lng: 3.0588 },
    { code: '17', name: 'Djelfa', lat: 34.6728, lng: 3.263 },
    { code: '18', name: 'Jijel', lat: 36.8206, lng: 5.7667 },
    { code: '19', name: 'Sétif', lat: 36.1898, lng: 5.4108 },
    { code: '20', name: 'Saïda', lat: 34.8303, lng: 0.1517 },
    { code: '21', name: 'Skikda', lat: 36.8762, lng: 6.9092 },
    { code: '22', name: 'Sidi Bel Abbès', lat: 35.1899, lng: -0.6308 },
    { code: '23', name: 'Annaba', lat: 36.9, lng: 7.7667 },
    { code: '24', name: 'Guelma', lat: 36.4621, lng: 7.4261 },
    { code: '25', name: 'Constantine', lat: 36.365, lng: 6.6147 },
    { code: '26', name: 'Médéa', lat: 36.2642, lng: 2.7539 },
    { code: '27', name: 'Mostaganem', lat: 35.9312, lng: 0.0892 },
    { code: '28', name: "M'Sila", lat: 35.7058, lng: 4.5419 },
    { code: '29', name: 'Mascara', lat: 35.3966, lng: 0.1403 },
    { code: '30', name: 'Ouargla', lat: 31.9493, lng: 5.325 },
    { code: '31', name: 'Oran', lat: 35.6969, lng: -0.6331 },
    { code: '32', name: 'El Bayadh', lat: 33.6832, lng: 1.0193 },
    { code: '33', name: 'Illizi', lat: 26.4833, lng: 8.4667 },
    { code: '34', name: 'Bordj Bou Arréridj', lat: 36.0732, lng: 4.7611 },
    { code: '35', name: 'Boumerdès', lat: 36.7664, lng: 3.4772 },
    { code: '36', name: 'El Tarf', lat: 36.7672, lng: 8.3138 },
    { code: '37', name: 'Tindouf', lat: 27.6711, lng: -8.1474 },
    { code: '38', name: 'Tissemsilt', lat: 35.6072, lng: 1.8108 },
    { code: '39', name: 'El Oued', lat: 33.3561, lng: 6.8632 },
    { code: '40', name: 'Khenchela', lat: 35.4358, lng: 7.1433 },
    { code: '41', name: 'Souk Ahras', lat: 36.2864, lng: 7.9511 },
    { code: '42', name: 'Tipaza', lat: 36.5897, lng: 2.4475 },
    { code: '43', name: 'Mila', lat: 36.4503, lng: 6.2644 },
    { code: '44', name: 'Aïn Defla', lat: 36.264, lng: 1.9679 },
    { code: '45', name: 'Naâma', lat: 33.2667, lng: -0.3167 },
    { code: '46', name: 'Aïn Témouchent', lat: 35.2975, lng: -1.1404 },
    { code: '47', name: 'Ghardaïa', lat: 32.4909, lng: 3.6735 },
    { code: '48', name: 'Relizane', lat: 35.7373, lng: 0.556 },
    { code: '49', name: 'Timimoun', lat: 29.2639, lng: 0.2309 },
    { code: '50', name: 'Bordj Badji Mokhtar', lat: 21.3278, lng: 0.9553 },
    { code: '51', name: 'Ouled Djellal', lat: 34.4333, lng: 5.0667 },
    { code: '52', name: 'Béni Abbès', lat: 30.1322, lng: -2.1667 },
    { code: '53', name: 'In Salah', lat: 27.1935, lng: 2.4607 },
    { code: '54', name: 'In Guezzam', lat: 19.5686, lng: 5.7722 },
    { code: '55', name: 'Touggourt', lat: 33.1053, lng: 6.058 },
    { code: '56', name: 'Djanet', lat: 24.5542, lng: 9.4844 },
    { code: '57', name: "El M'Ghair", lat: 33.9506, lng: 5.9242 },
    { code: '58', name: 'El Meniaa', lat: 30.5792, lng: 2.8792 },
];

export function wilayaName(code: string | null | undefined): string {
    if (!code) {
        return '';
    }

    return WILAYAS.find((w) => w.code === code)?.name ?? code;
}

export function wilayaCoords(code: string | null | undefined): {
    lat: number;
    lng: number;
} {
    const match = WILAYAS.find((w) => w.code === code);
    if (match) {
        return { lat: match.lat, lng: match.lng };
    }

    return { lat: 36.7538, lng: 3.0588 };
}
