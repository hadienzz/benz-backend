import { NextFunction, Request, Response } from "express";

import { APIResponse } from "../../utils/response.util";
import { branchService } from "./branch.service";

const listBranches = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const data = await branchService.listBranches();

    res.status(200).json({
      status: "success",
      message: "Branches fetched successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const getBranchDetail = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const { branchId } = req.params as unknown as { branchId: string };
    const data = await branchService.getBranchDetail(branchId);

    res.status(200).json({
      status: "success",
      message: "Branch fetched successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const getAvailableSlots = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const { branchId } = req.params as unknown as { branchId: string };
    const query = req.query as unknown as { date?: string };
    const data = await branchService.getAvailableSlots(
      branchId,
      query.date,
    );

    res.status(200).json({
      status: "success",
      message: "Branch slots fetched successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const createBranch = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const data = await branchService.createBranch(req.body);

    res.status(201).json({
      status: "success",
      message: "Branch created successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const updateBranch = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const { branchId } = req.params as unknown as { branchId: string };
    const data = await branchService.updateBranch(branchId, req.body);

    res.status(200).json({
      status: "success",
      message: "Branch updated successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

const deactivateBranch = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const { branchId } = req.params as unknown as { branchId: string };
    const data = await branchService.deactivateBranch(branchId);

    res.status(200).json({
      status: "success",
      message: "Branch deactivated successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const branchController = {
  listBranches,
  getBranchDetail,
  getAvailableSlots,
  createBranch,
  updateBranch,
  deactivateBranch,
};
