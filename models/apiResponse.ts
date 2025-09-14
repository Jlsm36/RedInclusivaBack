interface ApiResponse<T = any> {
    success: boolean;         // true si la operación fue exitosa
    message: string;          // mensaje para el usuario
    data?: T;                 // datos devueltos (puede ser array, objeto, etc.)
    errors?: any;             // detalles de error (opcional)
}