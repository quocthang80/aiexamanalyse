export enum BloomLevel {
    Nho = "Nhớ",
    Hieu = "Hiểu",
    VanDung = "Vận dụng",
    PhanTich = "Phân tích",
    TongHop = "Tổng hợp",
    DanhGia = "Đánh giá",
}

export interface Question {
    cau_hoi: string;
    muc_do_bloom: BloomLevel;
    mon_hoc: string;
    chu_de: string;
    giai_chi_tiet?: string; // Detailed solution
}