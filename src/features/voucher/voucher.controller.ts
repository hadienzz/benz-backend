import { NextFunction, Request, Response } from "express";

import { APIResponse } from "../../utils/response.util";
import { voucherService } from "./voucher.service";

const scanVoucher = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const data = await voucherService.scanVoucher(req.user!.id, req.body);

    res.status(200).json({
      status: "success",
      message: "Voucher scanned successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const voucherController = {
  scanVoucher,
};
