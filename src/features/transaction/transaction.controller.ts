import { NextFunction, Request, Response } from "express";

import { APIResponse } from "../../utils/response.util";
import { transactionService } from "./transaction.service";

const createServiceTransaction = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const data = await transactionService.createServiceTransaction(req.body);

    res.status(201).json({
      status: "success",
      message: "Service transaction created successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const transactionController = {
  createServiceTransaction,
};
