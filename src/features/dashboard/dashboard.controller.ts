import { NextFunction, Request, Response } from "express";

import { APIResponse } from "../../utils/response.util";
import { dashboardService } from "./dashboard.service";
import { DashboardSummaryQuery } from "./dashboard.schema";

const getDashboardSummary = async (
  req: Request,
  res: Response<APIResponse>,
  next: NextFunction,
) => {
  try {
    const query = req.query as unknown as DashboardSummaryQuery;
    const data = await dashboardService.getDashboardSummary(query.recent_limit);

    res.status(200).json({
      status: "success",
      message: "Dashboard summary fetched successfully",
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const dashboardController = {
  getDashboardSummary,
};
