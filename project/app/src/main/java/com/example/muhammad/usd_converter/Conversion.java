package com.example.muhammad.usd_converter;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Currency;

public final class Conversion {
    private Conversion() {}
    public static BigDecimal amount(String value) {
        String text = value.trim();
        if (!text.matches("[0-9]+(\\.[0-9]{1,2})?"))
            throw new IllegalArgumentException("Enter dollars and up to two cents digits.");
        BigDecimal amount = new BigDecimal(text);
        if (amount.compareTo(new BigDecimal("1000000000000")) > 0)
            throw new IllegalArgumentException("Amount is too large.");
        return amount;
    }
    public static BigDecimal assetAmount(String value) {
        String text = value.trim();
        if (text.isEmpty() || text.equals("."))
            throw new IllegalArgumentException("Enter an amount to convert.");
        int point = text.indexOf('.');
        if (point != text.lastIndexOf('.'))
            throw new IllegalArgumentException("Enter an amount with a single decimal point.");
        if (!text.matches("[0-9.]+"))
            throw new IllegalArgumentException("Enter a nonnegative amount using digits and a decimal point.");

        String whole = point < 0 ? text : text.substring(0, point);
        String fraction = point < 0 ? "" : text.substring(point + 1);
        String normalized = (whole.isEmpty() ? "0" : whole) + (fraction.isEmpty() ? "" : "." + fraction);
        String limitMessage = "Enter 0 to 1 trillion, with up to 8 decimal places.";
        if (normalized.length() > 22 || fraction.length() > 8)
            throw new IllegalArgumentException(limitMessage);
        BigDecimal amount = new BigDecimal(normalized);
        if (amount.compareTo(new BigDecimal("1000000000000")) > 0)
            throw new IllegalArgumentException(limitMessage);
        return amount;
    }
    /** Both quotes are asset units per USD; round only the final result. */
    public static BigDecimal cross(BigDecimal amount,BigDecimal source,BigDecimal target,String code) {
        if(amount.signum()<0)throw new IllegalArgumentException("Invalid amount");
        validate(source);validate(target);
        return amount.multiply(target).divide(source,digits(code),RoundingMode.HALF_UP);
    }
    private static void validate(BigDecimal rate) {
        if(rate.signum()<=0 || rate.precision()>30 || Math.abs(rate.scale())>30)throw new IllegalArgumentException("Invalid rate");
    }
    public static int digits(String code) {
        if(code.equals("SAT") || code.equals("DROP")) return 0;
        if (code.equals("BTC") || code.equals("ETH") || code.equals("BCH") || code.equals("LTC")) return 8;
        if (code.equals("XRP")) return 6;
        if (code.equals("XAU") || code.equals("XAG") || code.equals("XPT") || code.equals("XPD")) return 8;
        try { return Math.max(0, Currency.getInstance(code).getDefaultFractionDigits()); }
        catch (IllegalArgumentException e) { return 2; } // New ISO codes on older Android releases.
    }
    public static BigDecimal convert(BigDecimal amount, BigDecimal rate, String code) {
        if (amount.signum() < 0 || rate.signum() <= 0 || rate.precision() > 30 || Math.abs(rate.scale()) > 30)
            throw new IllegalArgumentException("Invalid amount or exchange rate.");
        return amount.multiply(rate).setScale(digits(code), RoundingMode.HALF_UP);
    }
}
